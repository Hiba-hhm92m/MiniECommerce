using ECommerce.Application.DTOs;
using ECommerce.Application.Interfaces;
using ECommerce.Domain.Entities;
using ECommerce.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace ECommerce.Infrastructure.Services
{
    public class CategoryService : ICategoryService
    {
        private readonly AppDbContext _db;

        public CategoryService(AppDbContext db) => _db = db;

        public async Task<CategoryDto> CreateAsync(SaveCategoryDto dto)
        {
            var category = new Category
            {
                Name = dto.Name
            };

            _db.Categories.Add(category);
            await _db.SaveChangesAsync();

            return (await GetByIdAsync(category.Id))!;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var category = await _db.Categories.FindAsync(id);
            if (category is null) return false;

            _db.Categories.Remove(category);
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<IReadOnlyList<CategoryDto>> GetAllAsync() =>
            await _db.Categories
            .AsNoTracking()
            .OrderBy(p => p.Name)
            .Select(p => new CategoryDto(p.Id, p.Name))
            .ToListAsync();

        public async Task<CategoryDto?> GetByIdAsync(int id) =>
        await _db.Categories
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new CategoryDto(p.Id, p.Name))
            .FirstOrDefaultAsync();

        public async Task<CategoryDto?> UpdateAsync(int id, SaveCategoryDto dto)
        {
            var category = await _db.Categories.FindAsync(id);
            if (category is null) return null;

            category.Name = dto.Name;

            await _db.SaveChangesAsync();
            return await GetByIdAsync(id);
        }
    }
}
