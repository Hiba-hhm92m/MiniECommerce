using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace ECommerce.Infrastructure.Data;

public class UtcDateTimeConverter : ValueConverter<DateTime, DateTime>
{
    public UtcDateTimeConverter()
        : base(
            v => v,                                          // writing: store the value as it is
            v => DateTime.SpecifyKind(v, DateTimeKind.Utc))  // reading: stamp it as UTC
    {
    }
}