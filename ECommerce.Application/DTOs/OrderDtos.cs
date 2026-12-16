using System.ComponentModel.DataAnnotations;
using ECommerce.Domain.Enums;

namespace ECommerce.Application.DTOs;

public class OrderLineDto
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    [Range(1, 99)]
    public int Quantity { get; set; }
}

public class CreateOrderDto
{
    [Required, MinLength(1), MaxLength(50)]
    public List<OrderLineDto> Items { get; set; } = new();

    [Required, MaxLength(150)] public string ShippingFullName { get; set; } = string.Empty;
    [Required, MaxLength(200)] public string ShippingAddress { get; set; } = string.Empty;
    [Required, MaxLength(100)] public string ShippingCity { get; set; } = string.Empty;
    [Required, MaxLength(20)] public string ShippingPostalCode { get; set; } = string.Empty;
    [Required, MaxLength(100)] public string ShippingCountry { get; set; } = string.Empty;
}

public record OrderItemDto(
    int ProductId, string ProductName, decimal UnitPrice, int Quantity, decimal LineTotal);

public record OrderDto(
    int Id,
    OrderStatus Status,
    decimal TotalAmount,
    DateTime CreatedAt,
    string ShippingFullName,
    string ShippingAddress,
    string ShippingCity,
    string ShippingPostalCode,
    string ShippingCountry,
    IReadOnlyList<OrderItemDto> Items);

public record AdminOrderDto(
    int Id, string CustomerEmail, OrderStatus Status,
    decimal TotalAmount, DateTime CreatedAt, int ItemCount);

public class UpdateOrderStatusDto
{
    [EnumDataType(typeof(OrderStatus))]
    public OrderStatus Status { get; set; }
}

public class OrderQueryParams
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public OrderStatus? Status { get; set; }
}