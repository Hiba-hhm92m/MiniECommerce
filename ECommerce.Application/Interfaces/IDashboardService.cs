using ECommerce.Application.DTOs;

namespace ECommerce.Application.Interfaces;

public interface IDashboardService
{
    Task<DashboardDto> GetAsync(int days);
}