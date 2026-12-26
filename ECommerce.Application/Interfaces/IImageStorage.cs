using ECommerce.Application.Common;

namespace ECommerce.Application.Interfaces;

public interface IImageStorage
{
    Task<Result<string>> SaveProductImageAsync(Stream content, CancellationToken cancellationToken = default);
    Task DeleteAsync(string? url);
}