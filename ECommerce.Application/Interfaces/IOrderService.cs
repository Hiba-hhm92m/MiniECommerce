using ECommerce.Application.Common;
using ECommerce.Application.DTOs;
using ECommerce.Domain.Enums;

namespace ECommerce.Application.Interfaces;

public interface IOrderService
{
    Task<Result<OrderDto>> CreateAsync(string userId, CreateOrderDto dto);
    Task<IReadOnlyList<OrderDto>> GetForUserAsync(string userId);
    Task<OrderDto?> GetByIdForUserAsync(string userId, int orderId);
    Task<Result<OrderDto>> CancelAsync(string userId, int orderId);

    Task<PagedResult<AdminOrderDto>> GetAdminPagedAsync(OrderQueryParams query);
    Task<OrderDto?> GetByIdAsync(int orderId);
    Task<Result<OrderDto>> UpdateStatusAsync(int orderId, OrderStatus status);
}