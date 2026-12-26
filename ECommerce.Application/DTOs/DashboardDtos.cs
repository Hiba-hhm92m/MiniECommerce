using ECommerce.Domain.Enums;

namespace ECommerce.Application.DTOs;

public record KpiDto(decimal Value, decimal PreviousValue);

public record DailyStatDto(DateOnly Date, decimal Revenue, int Orders);

public record StatusCountDto(OrderStatus Status, int Count);

public record TopProductDto(int ProductId, string Name, int UnitsSold, decimal Revenue);

public record CategoryRevenueDto(string Category, decimal Revenue);

public record LowStockProductDto(int Id, string Name, int StockQuantity);

public record DashboardDto(
    int Days,
    KpiDto Revenue,
    KpiDto Orders,
    KpiDto AverageOrderValue,
    KpiDto ActiveCustomers,
    int PendingOrders,
    int LowStockCount,
    int LowStockThreshold,
    IReadOnlyList<DailyStatDto> Daily,
    IReadOnlyList<StatusCountDto> OrdersByStatus,
    IReadOnlyList<TopProductDto> TopProducts,
    IReadOnlyList<CategoryRevenueDto> RevenueByCategory,
    IReadOnlyList<LowStockProductDto> LowStock,
    IReadOnlyList<AdminOrderDto> RecentOrders);