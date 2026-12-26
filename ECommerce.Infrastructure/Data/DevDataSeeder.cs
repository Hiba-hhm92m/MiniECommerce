using ECommerce.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using ECommerce.Domain.Enums;
using ECommerce.Infrastructure.Identity;

namespace ECommerce.Infrastructure.Data;

public static class DevDataSeeder
{
    public static async Task SeedFashionCatalogAsync(AppDbContext db)
    {
        if (await db.Products.AnyAsync()) return;

        var categories = await db.Categories.ToDictionaryAsync(c => c.Name, c => c.Id);
        if (!categories.ContainsKey("Women")) return;

        var items = new (string Category, string Name, string Description, decimal Price, int Stock, bool Featured)[]
        {
        ("Women", "Linen Wrap Dress", "A breezy wrap dress in washed European linen, cut to a relaxed midi length.", 89m, 14, true),
        ("Women", "Merino Crew Sweater", "Fine-gauge merino wool with a soft hand and a clean, close fit.", 79m, 22, true),
        ("Women", "High-Rise Straight Jeans", "Rigid organic denim with a high rise and a straight, full-length leg.", 69m, 30, false),
        ("Women", "Silk Blend Blouse", "A fluid silk-blend blouse with a concealed placket and a soft drape.", 74m, 3, false),
        ("Men", "Oxford Button-Down Shirt", "Classic oxford cotton with a button-down collar and a tailored body.", 64m, 25, true),
        ("Men", "Tapered Chino Trousers", "Stretch cotton twill chinos with a mid rise and a tapered leg.", 72m, 18, false),
        ("Men", "Wool Blend Overcoat", "A single-breasted overcoat in a heavyweight wool blend, fully lined.", 189m, 8, true),
        ("Men", "Organic Cotton T-Shirt", "A midweight tee in organic cotton, pre-washed for a lived-in feel.", 29m, 60, false),
        ("Accessories", "Leather Card Holder", "Slim vegetable-tanned leather holder with four card slots.", 39m, 40, false),
        ("Accessories", "Wool Scarf", "A generous brushed-wool scarf with a soft fringed edge.", 45m, 17, false),
        ("Accessories", "Canvas Tote Bag", "Heavyweight canvas tote with an inner pocket and reinforced handles.", 34m, 0, false),
        ("Accessories", "Minimal Steel Watch", "A slim stainless-steel watch with a mesh strap and a scratch-resistant face.", 129m, 9, true),
        ("Footwear", "Leather Chelsea Boots", "Hand-finished leather boots on a durable stitched sole.", 149m, 12, true),
        ("Footwear", "Canvas Low-Top Sneakers", "Everyday canvas sneakers with a vulcanised rubber sole.", 59m, 35, false),
        ("Footwear", "Suede Loafers", "Soft suede loafers with a flexible leather sole.", 119m, 5, false),
        ("Footwear", "Trail Running Shoes", "Lightweight trail shoes with a grippy lugged outsole.", 99m, 20, false)
        };

        var now = DateTime.UtcNow;

        db.Products.AddRange(items.Select((x, i) => new Product
        {
            Name = x.Name,
            Description = x.Description,
            Price = x.Price,
            StockQuantity = x.Stock,
            CategoryId = categories[x.Category],
            IsFeatured = x.Featured,
            CreatedAt = now.AddDays(-i * 2)   // staggered, so "New in" has a real order
        }));

        await db.SaveChangesAsync();
    }
    public static async Task SeedOrdersAsync(AppDbContext db, int count = 250)
    {
        if (await db.Orders.CountAsync() >= 50) return;

        // a handful of customers who cannot log in (no password), for variety
        if (await db.Users.CountAsync() < 10)
        {
            for (var i = 1; i <= 8; i++)
            {
                var email = $"sample{i}@shop.local";
                db.Users.Add(new ApplicationUser
                {
                    Id = Guid.NewGuid().ToString(),
                    UserName = email,
                    NormalizedUserName = email.ToUpperInvariant(),
                    Email = email,
                    NormalizedEmail = email.ToUpperInvariant(),
                    EmailConfirmed = true,
                    SecurityStamp = Guid.NewGuid().ToString(),
                    FirstName = "Sample",
                    LastName = $"Customer {i}"
                });
            }
            await db.SaveChangesAsync();
        }

        var userIds = await db.Users.Select(u => u.Id).ToListAsync();
        var products = await db.Products.AsNoTracking()
            .Where(p => !p.Name.StartsWith("Bulk product"))
            .OrderBy(p => p.Id)
            .Take(60)
            .ToListAsync();

        if (userIds.Count == 0 || products.Count == 0) return;

        var random = new Random(7);
        var statuses = new[]
        {
        OrderStatus.Pending, OrderStatus.Paid, OrderStatus.Paid, OrderStatus.Paid,
        OrderStatus.Shipped, OrderStatus.Shipped,
        OrderStatus.Delivered, OrderStatus.Delivered, OrderStatus.Delivered,
        OrderStatus.Cancelled
    };

        var orders = new List<Order>();
        for (var n = 0; n < count; n++)
        {
            var order = new Order
            {
                UserId = userIds[random.Next(userIds.Count)],
                Status = statuses[random.Next(statuses.Length)],
                CreatedAt = DateTime.UtcNow.AddDays(-random.Next(0, 90)).AddMinutes(-random.Next(0, 1440)),
                ShippingFullName = "Sample Customer",
                ShippingAddress = "1 Sample Street",
                ShippingCity = "Zurich",
                ShippingPostalCode = "8001",
                ShippingCountry = "Switzerland"
            };

            foreach (var product in products.OrderBy(_ => random.Next()).Take(random.Next(1, 5)))
            {
                order.Items.Add(new OrderItem
                {
                    ProductId = product.Id,
                    ProductName = product.Name,
                    UnitPrice = product.Price,
                    Quantity = random.Next(1, 4)
                });
            }

            order.TotalAmount = order.Items.Sum(i => i.UnitPrice * i.Quantity);
            orders.Add(order);
        }

        db.Orders.AddRange(orders);
        await db.SaveChangesAsync();
    }
}