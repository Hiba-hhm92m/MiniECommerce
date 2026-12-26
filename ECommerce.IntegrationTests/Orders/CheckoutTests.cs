using ECommerce.Application.Common;
using ECommerce.Application.DTOs;
using ECommerce.Domain.Enums;
using ECommerce.Infrastructure.Services;
using ECommerce.IntegrationTests.Support;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.IntegrationTests.Orders;

[Collection(DatabaseCollection.Name)]
public class CheckoutTests(SqlServerFixture fixture) : DatabaseTest(fixture)
{
    [Fact]
    public async Task Checkout_ValidOrder_ReducesStockAndTotalsCorrectly()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(price: 25m, stock: 5);

        await using var db = NewContext();
        var result = await new OrderService(db).CreateAsync(userId, Checkout((product.Id, 2)));

        Assert.True(result.Succeeded);
        Assert.Equal(50m, result.Value!.TotalAmount);
        Assert.Equal(OrderStatus.Pending, result.Value.Status);
        Assert.Equal(3, await StockOfAsync(product.Id));
    }

    [Fact]
    public async Task Checkout_PriceChangesLater_OrderKeepsThePriceThatWasPaid()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(name: "Linen Dress", price: 25m);
        var order = await PlaceAsync(userId, (product.Id, 1));

        await using (var db = NewContext())
        {
            await db.Products.Where(p => p.Id == product.Id)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.Price, 99m).SetProperty(p => p.Name, "Renamed"));
        }

        await using var verify = NewContext();
        var saved = await new OrderService(verify).GetByIdAsync(order.Id);

        Assert.Equal(25m, saved!.Items.Single().UnitPrice);
        Assert.Equal("Linen Dress", saved.Items.Single().ProductName);
    }

    [Fact]
    public async Task Checkout_NotEnoughStock_ReturnsConflictAndLeavesNothingChanged()
    {
        var userId = await AddUserAsync();
        var plenty = await AddProductAsync("Plenty", stock: 10);     // lower id: processed first
        var scarce = await AddProductAsync("Scarce", stock: 1);

        await using var db = NewContext();
        var result = await new OrderService(db).CreateAsync(userId, Checkout((plenty.Id, 2), (scarce.Id, 3)));

        Assert.Equal(ResultStatus.Conflict, result.Status);

        // the first line was already decremented when the second one failed: it must be rolled back
        Assert.Equal(10, await StockOfAsync(plenty.Id));
        Assert.Equal(1, await StockOfAsync(scarce.Id));

        await using var verify = NewContext();
        Assert.Empty(await verify.Orders.ToListAsync());
    }

    [Fact]
    public async Task Checkout_SameProductTwice_IsMergedIntoOneLine()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(stock: 10);

        var order = await PlaceAsync(userId, (product.Id, 1), (product.Id, 1));

        Assert.Equal(2, order.Items.Single().Quantity);
    }

    [Fact]
    public async Task Checkout_UnknownProduct_IsRejected()
    {
        var userId = await AddUserAsync();

        await using var db = NewContext();
        var result = await new OrderService(db).CreateAsync(userId, Checkout((999_999, 1)));

        Assert.Equal(ResultStatus.Invalid, result.Status);
    }

    [Fact]
    public async Task Checkout_MoreThanNinetyNineOfOneProduct_IsRejected()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(stock: 500);

        await using var db = NewContext();
        var result = await new OrderService(db).CreateAsync(userId, Checkout((product.Id, 100)));

        Assert.Equal(ResultStatus.Invalid, result.Status);
        Assert.Equal(500, await StockOfAsync(product.Id));
    }

    [Fact]
    public async Task Checkout_TenBuyersForThreeItems_SellsExactlyThree()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(stock: 3);

        // ten buyers hit the shop at the same moment, each with their own database connection
        var attempts = Enumerable.Range(0, 10).Select(_ => Task.Run(async () =>
        {
            await using var db = NewContext();
            return await new OrderService(db).CreateAsync(userId, Checkout((product.Id, 1)));
        }));

        var results = await Task.WhenAll(attempts);

        Assert.Equal(3, results.Count(r => r.Succeeded));
        Assert.Equal(7, results.Count(r => r.Status == ResultStatus.Conflict));
        Assert.Equal(0, await StockOfAsync(product.Id));

        await using var verify = NewContext();
        Assert.Equal(3, await verify.Orders.CountAsync());
    }

    [Fact]
    public async Task Checkout_OverlappingProductsInOppositeOrder_NeverDeadlocks()
    {
        var userId = await AddUserAsync();
        var a = await AddProductAsync("A", stock: 1000);
        var b = await AddProductAsync("B", stock: 1000);

        var attempts = Enumerable.Range(0, 20).Select(i => Task.Run(async () =>
        {
            await using var db = NewContext();
            var order = i % 2 == 0
                ? Checkout((a.Id, 1), (b.Id, 1))
                : Checkout((b.Id, 1), (a.Id, 1));

            return await new OrderService(db).CreateAsync(userId, order);
        }));

        var results = await Task.WhenAll(attempts);   // a deadlock victim would surface as an exception here

        Assert.All(results, r => Assert.True(r.Succeeded));
        Assert.Equal(980, await StockOfAsync(a.Id));
        Assert.Equal(980, await StockOfAsync(b.Id));
    }

    [Fact]
    public async Task GetOrder_BelongingToSomeoneElse_IsNotFound()
    {
        var alice = await AddUserAsync();
        var bob = await AddUserAsync();
        var product = await AddProductAsync();
        var order = await PlaceAsync(alice, (product.Id, 1));

        await using var db = NewContext();
        var service = new OrderService(db);

        Assert.NotNull(await service.GetByIdForUserAsync(alice, order.Id));
        Assert.Null(await service.GetByIdForUserAsync(bob, order.Id));
    }

    [Fact]
    public async Task Cancel_PendingOrder_ReturnsTheStock()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(stock: 5);
        var order = await PlaceAsync(userId, (product.Id, 2));
        Assert.Equal(3, await StockOfAsync(product.Id));

        await using var db = NewContext();
        var result = await new OrderService(db).CancelAsync(userId, order.Id);

        Assert.True(result.Succeeded);
        Assert.Equal(OrderStatus.Cancelled, result.Value!.Status);
        Assert.Equal(5, await StockOfAsync(product.Id));
    }

    [Fact]
    public async Task Cancel_SomeoneElsesOrder_IsNotFound()
    {
        var alice = await AddUserAsync();
        var bob = await AddUserAsync();
        var product = await AddProductAsync(stock: 5);
        var order = await PlaceAsync(alice, (product.Id, 1));

        await using var db = NewContext();
        var result = await new OrderService(db).CancelAsync(bob, order.Id);

        Assert.Equal(ResultStatus.NotFound, result.Status);
        Assert.Equal(4, await StockOfAsync(product.Id));      // nothing was given back
    }

    [Fact]
    public async Task UpdateStatus_SkippingAStep_IsRejected()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync();
        var order = await PlaceAsync(userId, (product.Id, 1));

        await using var db = NewContext();
        var result = await new OrderService(db).UpdateStatusAsync(order.Id, OrderStatus.Shipped);

        Assert.Equal(ResultStatus.Conflict, result.Status);
    }

    [Fact]
    public async Task UpdateStatus_CancellingAPaidOrder_ReturnsTheStock()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync(stock: 5);
        var order = await PlaceAsync(userId, (product.Id, 2));

        await using (var db = NewContext())
            Assert.True((await new OrderService(db).UpdateStatusAsync(order.Id, OrderStatus.Paid)).Succeeded);

        await using (var db = NewContext())
            Assert.True((await new OrderService(db).UpdateStatusAsync(order.Id, OrderStatus.Cancelled)).Succeeded);

        Assert.Equal(5, await StockOfAsync(product.Id));
    }

    [Fact]
    public async Task CreatedAt_IsReadBackAsUtc()
    {
        var userId = await AddUserAsync();
        var product = await AddProductAsync();
        var when = new DateTime(2026, 12, 1, 8, 30, 0, DateTimeKind.Utc);
        var order = await AddOrderAsync(userId, OrderStatus.Paid, when, (product, 1));

        await using var db = NewContext();
        var loaded = await db.Orders.AsNoTracking().SingleAsync(o => o.Id == order.Id);

        // regression test for the "dates shown in the wrong timezone" bug from step 11
        Assert.Equal(DateTimeKind.Utc, loaded.CreatedAt.Kind);
        Assert.Equal(when, loaded.CreatedAt);
    }

    private async Task<OrderDto> PlaceAsync(string userId, params (int ProductId, int Quantity)[] lines)
    {
        await using var db = NewContext();
        var result = await new OrderService(db).CreateAsync(userId, Checkout(lines));

        Assert.True(result.Succeeded, string.Join("; ", result.Errors));
        return result.Value!;
    }
}