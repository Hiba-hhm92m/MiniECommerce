using ECommerce.Application.DTOs;
using ECommerce.Domain.Entities;
using ECommerce.Domain.Enums;
using ECommerce.Infrastructure.Data;
using ECommerce.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.IntegrationTests.Support;

public abstract class DatabaseTest(SqlServerFixture fixture) : IAsyncLifetime
{
    // runs before every test: an empty database
    public Task InitializeAsync() => fixture.ResetAsync();
    public Task DisposeAsync() => Task.CompletedTask;

    protected AppDbContext NewContext() => fixture.CreateContext();

    protected async Task<string> AddUserAsync(string? email = null)
    {
        email ??= $"user-{Guid.NewGuid():N}@tests.local";

        await using var db = NewContext();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid().ToString(),
            UserName = email,
            NormalizedUserName = email.ToUpperInvariant(),
            Email = email,
            NormalizedEmail = email.ToUpperInvariant(),
            EmailConfirmed = true,
            SecurityStamp = Guid.NewGuid().ToString(),
            FirstName = "Test",
            LastName = "User"
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    protected async Task<Product> AddProductAsync(
        string name = "Test product", decimal price = 10m, int stock = 10,
        int categoryId = 1, string? imageUrl = null, bool featured = false)
    {
        await using var db = NewContext();
        var product = new Product
        {
            Name = name,
            Description = "Test",
            Price = price,
            StockQuantity = stock,
            CategoryId = categoryId,
            ImageUrl = imageUrl,
            IsFeatured = featured
        };
        db.Products.Add(product);
        await db.SaveChangesAsync();
        return product;
    }

    protected async Task AddProductsAsync(int count, Func<int, decimal> price)
    {
        await using var db = NewContext();
        db.Products.AddRange(Enumerable.Range(1, count).Select(i => new Product
        {
            Name = $"Product {i:00}",
            Description = "Test",
            Price = price(i),
            StockQuantity = 10,
            CategoryId = 1
        }));
        await db.SaveChangesAsync();
    }

    protected async Task<Order> AddOrderAsync(
        string userId, OrderStatus status, DateTime createdAtUtc,
        params (Product Product, int Quantity)[] lines)
    {
        var order = new Order
        {
            UserId = userId,
            Status = status,
            CreatedAt = createdAtUtc,
            ShippingFullName = "Test",
            ShippingAddress = "1 Test Street",
            ShippingCity = "Zurich",
            ShippingPostalCode = "8001",
            ShippingCountry = "Switzerland"
        };

        foreach (var (product, quantity) in lines)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                ProductName = product.Name,
                UnitPrice = product.Price,
                Quantity = quantity
            });
        }
        order.TotalAmount = order.Items.Sum(i => i.UnitPrice * i.Quantity);

        await using var db = NewContext();
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        return order;
    }

    protected async Task<int> StockOfAsync(int productId)
    {
        await using var db = NewContext();
        return await db.Products.Where(p => p.Id == productId).Select(p => p.StockQuantity).SingleAsync();
    }

    protected static CreateOrderDto Checkout(params (int ProductId, int Quantity)[] lines) => new()
    {
        Items = lines.Select(l => new OrderLineDto { ProductId = l.ProductId, Quantity = l.Quantity }).ToList(),
        ShippingFullName = "Test Customer",
        ShippingAddress = "12 Example Street",
        ShippingCity = "Zurich",
        ShippingPostalCode = "8001",
        ShippingCountry = "Switzerland"
    };
}