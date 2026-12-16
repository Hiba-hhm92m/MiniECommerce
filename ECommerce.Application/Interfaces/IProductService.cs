using ECommerce.Application.DTOs;

namespace ECommerce.Application.Interfaces;

public interface IProductService
{
    Task<IReadOnlyList<ProductDto>> GetAllAsync();
    Task<PagedResult<ProductDto>> GetPagedAsync(ProductQueryParams query);
    Task<ProductDto?> GetByIdAsync(int id);
    Task<bool> CategoryExistsAsync(int categoryId);
    Task<ProductDto> CreateAsync(SaveProductDto dto);
    Task<ProductDto?> UpdateAsync(int id, SaveProductDto dto);
    Task<bool> DeleteAsync(int id);
}