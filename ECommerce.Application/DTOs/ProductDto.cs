namespace ECommerce.Application.DTOs;

public record ProductDto(
    int Id,
    string Name,
    string Description,
    decimal Price,
    int StockQuantity,
    string? ImageUrl,
    int CategoryId,
    string CategoryName, 
    bool IsFeatured, 
    DateTime CreatedAt);