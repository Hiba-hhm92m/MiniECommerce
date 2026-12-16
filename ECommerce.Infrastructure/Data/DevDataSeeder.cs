using ECommerce.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.Infrastructure.Data;

public static class DevDataSeeder
{
    public static async Task SeedProductsAsync(AppDbContext db, int count = 40)
    {
        if (await db.Products.CountAsync() >= count) return;

        var categories = await db.Categories.ToListAsync();
        if (categories.Count == 0) return;

        var random = new Random(42);
        var products = Enumerable.Range(1, count).Select(i => new Product
        {
            Name = $"Sample product {i:00}",
            Description = "Generated sample data for testing pagination.",
            Price = Math.Round((decimal)(random.NextDouble() * 200 + 5), 2),
            StockQuantity = random.Next(0, 100),
            CategoryId = categories[i % categories.Count].Id
        });

        db.Products.AddRange(products);
        await db.SaveChangesAsync();
    }
}