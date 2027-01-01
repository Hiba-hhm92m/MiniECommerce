using ECommerce.Application.DTOs;
using ECommerce.Application.Interfaces;
using ECommerce.Domain.Entities;
using ECommerce.Domain.Enums;
using ECommerce.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.Infrastructure.Services;

public class DashboardService : IDashboardService
{
    private const int LowStockThreshold = 5;

    private readonly AppDbContext _db;
    private readonly TimeProvider _time;

    public DashboardService(AppDbContext db, TimeProvider time)
    {
        _db = db;
        _time = time;
    }

    public async Task<DashboardDto> GetAsync(int days)
    {
        days = Math.Clamp(days, 1, 365);

        // Whole UTC days. "30 days" = today plus the 29 days before it.
        var to = _time.GetUtcNow().UtcDateTime.Date.AddDays(1);         // exclusive upper bound
        var from = to.AddDays(-days);                     // inclusive
        var previousFrom = from.AddDays(-days);

        var orders = _db.Orders.AsNoTracking();
        var current = orders.Where(o => o.CreatedAt >= from && o.CreatedAt < to);
        var previous = orders.Where(o => o.CreatedAt >= previousFrom && o.CreatedAt < from);

        var currentTotals = await TotalsAsync(current);
        var previousTotals = await TotalsAsync(previous);

        // --- daily series (zero-filled) ---
        var revenueByDay = await Paid(current)
            .GroupBy(o => o.CreatedAt.Date)
            .Select(g => new { Day = g.Key, Revenue = g.Sum(o => o.TotalAmount) })
            .ToDictionaryAsync(x => x.Day, x => x.Revenue);

        var ordersByDay = await current
            .GroupBy(o => o.CreatedAt.Date)
            .Select(g => new { Day = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Day, x => x.Count);

        var daily = Enumerable.Range(0, days)
            .Select(i => from.AddDays(i))
            .Select(day => new DailyStatDto(
                DateOnly.FromDateTime(day),
                revenueByDay.GetValueOrDefault(day),
                ordersByDay.GetValueOrDefault(day)))
            .ToList();

        // --- orders by status (every status, even with 0) ---
        var statusCounts = await current
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        var ordersByStatus = Enum.GetValues<OrderStatus>()
            .Select(s => new StatusCountDto(s, statusCounts.FirstOrDefault(x => x.Status == s)?.Count ?? 0))
            .ToList();

        // --- order lines that belong to revenue orders in the period ---
        var lines = from i in _db.OrderItems.AsNoTracking()
                    join o in Paid(current) on i.OrderId equals o.Id
                    select i;

        var top = await lines
            .GroupBy(i => i.ProductId)
            .Select(g => new
            {
                ProductId = g.Key,
                Name = g.Max(i => i.ProductName),
                Units = g.Sum(i => i.Quantity),
                Revenue = g.Sum(i => i.UnitPrice * i.Quantity)
            })
            .OrderByDescending(x => x.Revenue)
            .Take(5)
            .ToListAsync();

        var topProducts = top
            .Select(x => new TopProductDto(x.ProductId, x.Name!, x.Units, x.Revenue))
            .ToList();

        var byCategory = await lines
            .GroupBy(i => i.Product.Category.Name)
            .Select(g => new { Category = g.Key, Revenue = g.Sum(i => i.UnitPrice * i.Quantity) })
            .OrderByDescending(x => x.Revenue)
            .ToListAsync();

        var revenueByCategory = byCategory
            .Select(x => new CategoryRevenueDto(x.Category, x.Revenue))
            .ToList();

        // --- things that need attention (not tied to the period) ---
        var pendingOrders = await _db.Orders.CountAsync(o => o.Status == OrderStatus.Pending);

        var lowStockQuery = _db.Products.AsNoTracking().Where(p => p.StockQuantity <= LowStockThreshold);
        var lowStockCount = await lowStockQuery.CountAsync();
        var lowStock = await lowStockQuery
            .OrderBy(p => p.StockQuantity).ThenBy(p => p.Name)
            .Take(5)
            .Select(p => new LowStockProductDto(p.Id, p.Name, p.StockQuantity))
            .ToListAsync();

        // --- recent orders ---
        var recentOrders = await (
                from o in _db.Orders.AsNoTracking()
                join u in _db.Users on o.UserId equals u.Id
                orderby o.CreatedAt descending, o.Id descending
                select new AdminOrderDto(o.Id, u.Email ?? string.Empty, o.Status,
                    o.TotalAmount, o.CreatedAt, o.Items.Count))
            .Take(5)
            .ToListAsync();

        return new DashboardDto(
            days,
            new KpiDto(currentTotals.Revenue, previousTotals.Revenue),
            new KpiDto(currentTotals.Orders, previousTotals.Orders),
            new KpiDto(AverageOrderValue(currentTotals), AverageOrderValue(previousTotals)),
            new KpiDto(currentTotals.Customers, previousTotals.Customers),
            pendingOrders,
            lowStockCount,
            LowStockThreshold,
            daily,
            ordersByStatus,
            topProducts,
            revenueByCategory,
            lowStock,
            recentOrders);
    }

    /// <summary>The single definition of revenue: money actually collected.</summary>
    private static IQueryable<Order> Paid(IQueryable<Order> orders) =>
        orders.Where(o => o.Status == OrderStatus.Paid
                       || o.Status == OrderStatus.Shipped
                       || o.Status == OrderStatus.Delivered);

    private sealed record Totals(decimal Revenue, int Orders, int PaidOrders, int Customers);

    private static async Task<Totals> TotalsAsync(IQueryable<Order> range)
    {
        var paid = Paid(range);

        return new Totals(
            await paid.SumAsync(o => o.TotalAmount),
            await range.CountAsync(),
            await paid.CountAsync(),
            await range.Select(o => o.UserId).Distinct().CountAsync());
    }

    private static decimal AverageOrderValue(Totals t) =>
        t.PaidOrders == 0 ? 0 : Math.Round(t.Revenue / t.PaidOrders, 2);
}