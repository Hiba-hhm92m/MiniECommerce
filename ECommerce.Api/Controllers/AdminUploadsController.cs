using ECommerce.Application.DTOs;
using ECommerce.Application.Interfaces;
using ECommerce.Domain.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ECommerce.Api.Controllers;

[ApiController]
[Route("api/admin/uploads")]
[Authorize(Roles = Roles.Admin)]
public class AdminUploadsController : ControllerBase
{
    private const long MaxBytes = 5 * 1024 * 1024;

    private readonly IImageStorage _images;

    public AdminUploadsController(IImageStorage images) => _images = images;

    [HttpPost("product-image")]
    [RequestSizeLimit(6 * 1024 * 1024)]   // a little headroom for the multipart envelope
    public async Task<ActionResult<UploadResultDto>> UploadProductImage(IFormFile file, CancellationToken ct)
    {
        if (file.Length == 0)
            return BadRequest(new { errors = new[] { "Choose an image file." } });

        if (file.Length > MaxBytes)
            return BadRequest(new { errors = new[] { "The image must be 5 MB or smaller." } });

        await using var stream = file.OpenReadStream();
        var result = await _images.SaveProductImageAsync(stream, ct);

        return result.Succeeded
            ? Ok(new UploadResultDto(result.Value!))
            : BadRequest(new { errors = result.Errors });
    }
}