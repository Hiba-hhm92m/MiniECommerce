using ECommerce.Application.DTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace ECommerce.Application.Interfaces
{
    public interface ICategoryService
    {
        Task<IReadOnlyList<CategoryDto>> GetAllAsync();
        Task<CategoryDto?> GetByIdAsync(int id);
        Task<CategoryDto> CreateAsync(SaveCategoryDto dto);
        Task<CategoryDto?> UpdateAsync(int id, SaveCategoryDto dto);
        Task<bool> DeleteAsync(int id);
    }
}
