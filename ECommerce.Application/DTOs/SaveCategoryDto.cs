using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace ECommerce.Application.DTOs
{
    public class SaveCategoryDto
    {
        [Required, MaxLength(200)]
        public string Name { get; set; } = string.Empty;
    }
}
