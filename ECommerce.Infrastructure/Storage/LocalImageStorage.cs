using ECommerce.Application.Common;
using ECommerce.Application.Interfaces;
using Microsoft.Extensions.Options;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Formats.Png;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;

namespace ECommerce.Infrastructure.Storage;

public class LocalImageStorage : IImageStorage
{
    private const string UrlPrefix = "/uploads/products/";
    private const int MaxOutputSize = 1200;
    private const int MaxSourceSize = 8000;

    private readonly string _folder;

    public LocalImageStorage(IOptions<ImageStorageOptions> options)
    {
        _folder = Path.Combine(options.Value.RootPath, "products");
        Directory.CreateDirectory(_folder);
    }

    public async Task<Result<string>> SaveProductImageAsync(Stream content, CancellationToken cancellationToken = default)
    {
        try
        {
            // 1. Look at the header only: format and size, without decoding pixels
            var info = await Image.IdentifyAsync(content, cancellationToken);

            if (info.Metadata.DecodedImageFormat is not (JpegFormat or PngFormat or WebpFormat))
                return Result<string>.Invalid("Use a JPG, PNG or WebP image.");

            if (info.Width > MaxSourceSize || info.Height > MaxSourceSize)
                return Result<string>.Invalid($"The image is too large (maximum {MaxSourceSize} x {MaxSourceSize} pixels).");

            // 2. Decode, fix the orientation, shrink, strip metadata, re-encode
            content.Position = 0;
            using var image = await Image.LoadAsync(content, cancellationToken);

            image.Mutate(x => x
                .AutoOrient()
                .Resize(new ResizeOptions
                {
                    Mode = ResizeMode.Max,
                    Size = new Size(MaxOutputSize, MaxOutputSize)
                }));

            image.Metadata.ExifProfile = null;
            image.Metadata.IptcProfile = null;
            image.Metadata.XmpProfile = null;

            var fileName = $"{Guid.NewGuid():N}.webp";
            await image.SaveAsWebpAsync(
                Path.Combine(_folder, fileName),
                new WebpEncoder { Quality = 80 },
                cancellationToken);

            return Result<string>.Ok($"{UrlPrefix}{fileName}");
        }
        catch (Exception ex) when (ex is UnknownImageFormatException or InvalidImageContentException or NotSupportedException)
        {
            return Result<string>.Invalid("The file is not a valid image.");
        }
    }

    public Task DeleteAsync(string? url)
    {
        if (string.IsNullOrWhiteSpace(url) || !url.StartsWith(UrlPrefix, StringComparison.Ordinal))
            return Task.CompletedTask;

        // GetFileName strips any directory part, so a crafted value cannot escape the folder
        var path = Path.Combine(_folder, Path.GetFileName(url));
        if (File.Exists(path)) File.Delete(path);

        return Task.CompletedTask;
    }
}