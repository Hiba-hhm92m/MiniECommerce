using ECommerce.Domain.Enums;
using ECommerce.Infrastructure.Services;
using ECommerce.IntegrationTests.Support;
using Microsoft.Extensions.Time.Testing;

namespace ECommerce.IntegrationTests.Dashboard;

[Collection(DatabaseCollection.Name)]
public class DashboardTests(SqlServerFixture fixture) : DatabaseTest(fixture)
{
    // a frozen clock: these tests give the same answer on any day
    private static readonly DateTimeOffset Now = new(2026, 12, 20, 10, 0, 0, TimeSpan.Zero);

    private async Task<ECommerce.Application.DTOs.DashboardDto> GetAsync(int days = 30)
    {
        await using var db = NewContext();
        return await new DashboardService(db, new FakeTimeProvider(Now)).GetAsync(days);
    }

    [Fact]
    public async Task Revenue_CountsOnlyPaidShippedAndDeliveredOrders()
    {
        var u1 = await AddUserAsync();
        var u2 = await AddUserAsync();
        var product = await AddProductAsync(price: 100m);

        await AddOrderAsync(u1, OrderStatus.Paid, new DateTime(2026, 12, 20, 9, 0, 0, DateTimeKind.Utc), (product, 1));       // 100
        await AddOrderAsync(u1, OrderStatus.Delivered, new DateTime(2026, 12, 18, 12, 0, 0, DateTimeKind.Utc), (product, 2)); // 200
        await AddOrderAsync(u1, OrderStatus.Shipped, new DateTime(2026, 12, 10, 12, 0, 0, DateTimeKind.Utc), (product, 1));   // 100
        await AddOrderAsync(u2, OrderStatus.Pending, new DateTime(2026, 12, 20, 8, 0, 0, DateTimeKind.Utc), (product, 5));    // not revenue
        await AddOrderAsync(u2, OrderStatus.Cancelled, new DateTime(2026, 12, 19, 8, 0, 0, DateTimeKind.Utc), (product, 3));  // not revenue
        await AddOrderAsync(u1, OrderStatus.Paid, new DateTime(2026, 11, 5, 12, 0, 0, DateTimeKind.Utc), (product, 1));       // previous period

        var result = await GetAsync();

        Assert.Equal(400m, result.Revenue.Value);
        Assert.Equal(100m, result.Revenue.PreviousValue);
        Assert.Equal(5m, result.Orders.Value);                 // every status counts as an order placed
        Assert.Equal(1m, result.Orders.PreviousValue);
        Assert.Equal(133.33m, result.AverageOrderValue.Value); // 400 / 3 paid orders
        Assert.Equal(2m, result.ActiveCustomers.Value);
        Assert.Equal(1m, result.ActiveCustomers.PreviousValue);
    }

    [Fact]
    public async Task Periods_AreHalfOpen_AnOrderOnTheBoundaryIsCountedOnce()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(price: 100m);

        // with "now" = 20 Dec and 30 days, the current period starts at 2026-11-21 00:00 UTC
        await AddOrderAsync(userId, OrderStatus.Paid, new DateTime(2026, 11, 20, 23, 59, 59, DateTimeKind.Utc), (product, 1));
        await AddOrderAsync(userId, OrderStatus.Paid, new DateTime(2026, 11, 21, 0, 0, 0, DateTimeKind.Utc), (product, 1));

        var result = await GetAsync();

        Assert.Equal(100m, result.Revenue.Value);           // only the one at 00:00:00
        Assert.Equal(100m, result.Revenue.PreviousValue);   // only the one at 23:59:59
    }

    [Fact]
    public async Task Daily_HasOneEntryPerDay_WithZerosForQuietDays()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(price: 100m);

        await AddOrderAsync(userId, OrderStatus.Paid, new DateTime(2026, 12, 20, 9, 0, 0, DateTimeKind.Utc), (product, 1));
        await AddOrderAsync(userId, OrderStatus.Paid, new DateTime(2026, 12, 16, 9, 0, 0, DateTimeKind.Utc), (product, 2));
        await AddOrderAsync(userId, OrderStatus.Pending, new DateTime(2026, 12, 17, 9, 0, 0, DateTimeKind.Utc), (product, 1));

        var result = await GetAsync(days: 7);

        Assert.Equal(7, result.Daily.Count);
        Assert.Equal(new DateOnly(2026, 12, 14), result.Daily[0].Date);
        Assert.Equal(new DateOnly(2026, 12, 20), result.Daily[^1].Date);

        var quiet = result.Daily.Single(d => d.Date == new DateOnly(2026, 12, 15));
        Assert.Equal(0m, quiet.Revenue);
        Assert.Equal(0, quiet.Orders);

        Assert.Equal(200m, result.Daily.Single(d => d.Date == new DateOnly(2026, 12, 16)).Revenue);

        var pendingDay = result.Daily.Single(d => d.Date == new DateOnly(2026, 12, 17));
        Assert.Equal(0m, pendingDay.Revenue);   // pending is not revenue...
        Assert.Equal(1, pendingDay.Orders);     // ...but it is an order
    }

    [Fact]
    public async Task TopProducts_AreRankedByRevenue_AndIgnoreCancelledOrders()
    {
        var userId = await AddUserAsync();
        var expensive = await AddProductAsync("Expensive", price: 100m);
        var cheap = await AddProductAsync("Cheap", price: 50m);
        var day = new DateTime(2026, 12, 15, 12, 0, 0, DateTimeKind.Utc);

        await AddOrderAsync(userId, OrderStatus.Paid, day, (expensive, 3));         // 300
        await AddOrderAsync(userId, OrderStatus.Paid, day, (cheap, 10));            // 500
        await AddOrderAsync(userId, OrderStatus.Cancelled, day, (expensive, 20));   // ignored

        var result = await GetAsync();

        Assert.Equal(["Cheap", "Expensive"], result.TopProducts.Select(p => p.Name));
        Assert.Equal(10, result.TopProducts[0].UnitsSold);
        Assert.Equal(500m, result.TopProducts[0].Revenue);
    }

    [Fact]
    public async Task RevenueByCategory_SumsPerCategory_LargestFirst()
    {
        var userId = await AddUserAsync();
        var first = await AddProductAsync("First", price: 100m, categoryId: 1);
        var second = await AddProductAsync("Second", price: 50m, categoryId: 2);
        var day = new DateTime(2026, 12, 15, 12, 0, 0, DateTimeKind.Utc);

        await AddOrderAsync(userId, OrderStatus.Paid, day, (first, 2));    // 200
        await AddOrderAsync(userId, OrderStatus.Paid, day, (second, 6));   // 300

        var result = await GetAsync();

        Assert.Equal([300m, 200m], result.RevenueByCategory.Select(c => c.Revenue));
    }

    [Fact]
    public async Task PendingOrders_AreCountedAcrossAllTime()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync();

        await AddOrderAsync(userId, OrderStatus.Pending, new DateTime(2026, 9, 1, 12, 0, 0, DateTimeKind.Utc), (product, 1));
        await AddOrderAsync(userId, OrderStatus.Pending, new DateTime(2026, 12, 20, 8, 0, 0, DateTimeKind.Utc), (product, 1));

        var result = await GetAsync(days: 7);

        Assert.Equal(2, result.PendingOrders);   // the old one is outside the period but still needs attention
    }

    [Fact]
    public async Task LowStock_CountsProductsAtOrBelowTheThreshold()
    {
        await AddProductAsync("Out", stock: 0);
        await AddProductAsync("Few", stock: 3);
        await AddProductAsync("Edge", stock: 5);
        await AddProductAsync("Plenty", stock: 6);

        var result = await GetAsync();

        Assert.Equal(3, result.LowStockCount);
        Assert.Equal("Out", result.LowStock[0].Name);   // emptiest first
    }
}