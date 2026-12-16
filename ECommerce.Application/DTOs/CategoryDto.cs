using ECommerce.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace ECommerce.Application.DTOs
{
    public record CategoryDto(
        int Id,
        string Name
        //ICollection<ProductDto> Products
    );
}
