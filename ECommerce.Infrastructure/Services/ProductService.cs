using ECommerce.Application.DTOs;
using ECommerce.Application.Interfaces;
using ECommerce.Domain.Entities;
using ECommerce.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.Infrastructure.Services;

public class ProductService : IProductService
{
    private readonly AppDbContext _db;

    public ProductService(AppDbContext db) => _db = db;

    public async Task<IReadOnlyList<ProductDto>> GetAllAsync() =>
        await _db.Products
            .AsNoTracking()
            .OrderBy(p => p.Name)
            .Select(p => new ProductDto(p.Id, p.Name, p.Description, p.Price,
                p.StockQuantity, p.ImageUrl, p.CategoryId, p.Category.Name))
            .ToListAsync();

    public async Task<PagedResult<ProductDto>> GetPagedAsync(ProductQueryParams q)
    {
        // never trust the client: clamp the values
        var page = Math.Max(1, q.Page);
        var pageSize = Math.Clamp(q.PageSize, 1, 50);

        var query = _db.Products.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var term = q.Search.Trim();
            query = query.Where(p => p.Name.Contains(term));
        }

        if (q.CategoryId is not null)
            query = query.Where(p => p.CategoryId == q.CategoryId);

        // count AFTER filtering, BEFORE paging
        var totalCount = await query.CountAsync();

        // whitelist of sortable fields (never pass a client string to OrderBy)
        IOrderedQueryable<Product> ordered = (q.SortBy?.ToLowerInvariant(), q.Descending) switch
        {
            ("price", false) => query.OrderBy(p => p.Price),
            ("price", true) => query.OrderByDescending(p => p.Price),
            ("stock", false) => query.OrderBy(p => p.StockQuantity),
            ("stock", true) => query.OrderByDescending(p => p.StockQuantity),
            ("category", false) => query.OrderBy(p => p.Category.Name),
            ("category", true) => query.OrderByDescending(p => p.Category.Name),
            (_, true) => query.OrderByDescending(p => p.Name),
            _ => query.OrderBy(p => p.Name)
        };

        var items = await ordered
            .ThenBy(p => p.Id)                       // tie-breaker: keeps page boundaries stable
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProductDto(p.Id, p.Name, p.Description, p.Price,
                p.StockQuantity, p.ImageUrl, p.CategoryId, p.Category.Name))
            .ToListAsync();

        return new PagedResult<ProductDto>(items, page, pageSize, totalCount);
    }
    public async Task<ProductDto?> GetByIdAsync(int id) =>
        await _db.Products
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new ProductDto(p.Id, p.Name, p.Description, p.Price,
                p.StockQuantity, p.ImageUrl, p.CategoryId, p.Category.Name))
            .FirstOrDefaultAsync();

    public Task<bool> CategoryExistsAsync(int categoryId) =>
        _db.Categories.AnyAsync(c => c.Id == categoryId);

    public async Task<ProductDto> CreateAsync(SaveProductDto dto)
    {
        var product = new Product
        {
            Name = dto.Name,
            Description = dto.Description,
            Price = dto.Price,
            StockQuantity = dto.StockQuantity,
            ImageUrl = dto.ImageUrl,
            CategoryId = dto.CategoryId
        };

        _db.Products.Add(product);
        await _db.SaveChangesAsync();

        return (await GetByIdAsync(product.Id))!;
    }

    public async Task<ProductDto?> UpdateAsync(int id, SaveProductDto dto)
    {
        var product = await _db.Products.FindAsync(id);
        if (product is null) return null;

        product.Name = dto.Name;
        product.Description = dto.Description;
        product.Price = dto.Price;
        product.StockQuantity = dto.StockQuantity;
        product.ImageUrl = dto.ImageUrl;
        product.CategoryId = dto.CategoryId;

        await _db.SaveChangesAsync();
        return await GetByIdAsync(id);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product is null) return false;

        _db.Products.Remove(product);
        await _db.SaveChangesAsync();
        return true;
    }
}