using ECommerce.Application.Common;
using ECommerce.Application.DTOs;
using ECommerce.Application.Interfaces;
using ECommerce.Domain.Entities;
using ECommerce.Domain.Enums;
using ECommerce.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.Infrastructure.Services;

public class OrderService : IOrderService
{
    private const int MaxQuantityPerProduct = 99;

    private readonly AppDbContext _db;

    public OrderService(AppDbContext db) => _db = db;

    public async Task<Result<OrderDto>> CreateAsync(string userId, CreateOrderDto dto)
    {
        // 1. Merge duplicate lines (the same product sent twice becomes one line)
        var lines = dto.Items
            .GroupBy(i => i.ProductId)
            .Select(g => new { ProductId = g.Key, Quantity = g.Sum(i => i.Quantity) })
            .OrderBy(l => l.ProductId)
            .ToList();

        if (lines.Any(l => l.Quantity > MaxQuantityPerProduct))
            return Result<OrderDto>.Invalid($"You can order at most {MaxQuantityPerProduct} of one product.");

        // 2. Load the products. The database is the source of truth for names and prices.
        var ids = lines.Select(l => l.ProductId).ToList();
        var products = await _db.Products
            .AsNoTracking()
            .Where(p => ids.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        var missing = ids.Where(id => !products.ContainsKey(id)).ToList();
        if (missing.Count > 0)
            return Result<OrderDto>.Invalid($"Unknown product id(s): {string.Join(", ", missing)}.");

        // 3. Everything below succeeds together or not at all
        await using var transaction = await _db.Database.BeginTransactionAsync();

        var order = new Order
        {
            UserId = userId,
            ShippingFullName = dto.ShippingFullName.Trim(),
            ShippingAddress = dto.ShippingAddress.Trim(),
            ShippingCity = dto.ShippingCity.Trim(),
            ShippingPostalCode = dto.ShippingPostalCode.Trim(),
            ShippingCountry = dto.ShippingCountry.Trim()
        };

        foreach (var line in lines)
        {
            var product = products[line.ProductId];
            var quantity = line.Quantity;

            // Atomic: take the stock ONLY IF enough is left, in a single SQL statement
            var affected = await _db.Products
                .Where(p => p.Id == line.ProductId && p.StockQuantity >= quantity)
                .ExecuteUpdateAsync(s => s.SetProperty(
                    p => p.StockQuantity, p => p.StockQuantity - quantity));

            if (affected == 0)
                return Result<OrderDto>.Conflict($"Not enough stock for \"{product.Name}\".");
            // leaving without CommitAsync: disposing the transaction rolls everything back

            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                ProductName = product.Name,
                UnitPrice = product.Price,
                Quantity = quantity
            });
        }

        order.TotalAmount = order.Items.Sum(i => i.UnitPrice * i.Quantity);

        _db.Orders.Add(order);
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Result<OrderDto>.Ok(ToDto(order));
    }
    public async Task<IReadOnlyList<OrderDto>> GetForUserAsync(string userId)
    {
        var orders = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(ToDto).ToList();
    }

    public async Task<OrderDto?> GetByIdForUserAsync(string userId, int orderId)
    {
        // The ownership check is part of the query: someone else's order is simply "not found"
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        return order is null ? null : ToDto(order);
    }

    public async Task<OrderDto?> GetByIdAsync(int orderId)
    {
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        return order is null ? null : ToDto(order);
    }

    public async Task<Result<OrderDto>> CancelAsync(string userId, int orderId)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        if (order is null) return Result<OrderDto>.NotFound();

        // customers may only cancel orders that have not been paid yet
        if (order.Status != OrderStatus.Pending)
            return Result<OrderDto>.Conflict("Only pending orders can be cancelled.");

        return await TransitionAsync(order, OrderStatus.Cancelled);
    }

    public async Task<Result<OrderDto>> UpdateStatusAsync(int orderId, OrderStatus status)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        if (order is null) return Result<OrderDto>.NotFound();

        return await TransitionAsync(order, status);
    }

    public async Task<PagedResult<AdminOrderDto>> GetAdminPagedAsync(OrderQueryParams q)
    {
        var page = Math.Max(1, q.Page);
        var pageSize = Math.Clamp(q.PageSize, 1, 50);

        var query = from o in _db.Orders.AsNoTracking()
                    join u in _db.Users on o.UserId equals u.Id
                    select new { Order = o, u.Email };

        if (q.Status is not null)
        {
            var status = q.Status.Value;
            query = query.Where(x => x.Order.Status == status);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(x => x.Order.CreatedAt)
            .ThenByDescending(x => x.Order.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new AdminOrderDto(
                x.Order.Id, x.Email ?? string.Empty, x.Order.Status,
                x.Order.TotalAmount, x.Order.CreatedAt, x.Order.Items.Count))
            .ToListAsync();

        return new PagedResult<AdminOrderDto>(items, page, pageSize, totalCount);
    }

    private async Task<Result<OrderDto>> TransitionAsync(Order order, OrderStatus next)
    {
        if (!order.CanTransitionTo(next))
            return Result<OrderDto>.Conflict($"An order cannot move from {order.Status} to {next}.");

        await using var transaction = await _db.Database.BeginTransactionAsync();

        // cancelling puts the stock back
        if (next == OrderStatus.Cancelled)
        {
            foreach (var item in order.Items)
            {
                var productId = item.ProductId;
                var quantity = item.Quantity;

                await _db.Products
                    .Where(p => p.Id == productId)
                    .ExecuteUpdateAsync(s => s.SetProperty(
                        p => p.StockQuantity, p => p.StockQuantity + quantity));
            }
        }

        order.Status = next;
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Result<OrderDto>.Ok(ToDto(order));
    }

    private static OrderDto ToDto(Order o) => new(
        o.Id, o.Status, o.TotalAmount, o.CreatedAt,
        o.ShippingFullName, o.ShippingAddress, o.ShippingCity,
        o.ShippingPostalCode, o.ShippingCountry,
        o.Items.Select(i => new OrderItemDto(
            i.ProductId, i.ProductName, i.UnitPrice, i.Quantity, i.UnitPrice * i.Quantity)).ToList());
}