using System.ComponentModel.DataAnnotations;

namespace ECommerce.Application.DTOs;

public class SaveProductDto
{
    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(2000)]
    public string Description { get; set; } = string.Empty;

    [Range(0.01, 1_000_000)]
    public decimal Price { get; set; }

    [Range(0, int.MaxValue)]
    public int StockQuantity { get; set; }

    [RegularExpression(@"^/uploads/products/[0-9a-f]{32}\.webp$", ErrorMessage = "Invalid image reference.")]
    public string? ImageUrl { get; set; }

    public bool IsFeatured { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }
}