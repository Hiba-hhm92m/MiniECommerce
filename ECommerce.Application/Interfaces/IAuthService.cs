using ECommerce.Application.DTOs;

namespace ECommerce.Application.Interfaces;

public class AuthResult
{
    public bool Succeeded { get; private init; }
    public AuthResponseDto? Response { get; private init; }
    public IReadOnlyList<string> Errors { get; private init; } = Array.Empty<string>();

    public static AuthResult Success(AuthResponseDto response) =>
        new() { Succeeded = true, Response = response };

    public static AuthResult Failure(IEnumerable<string> errors) =>
        new() { Succeeded = false, Errors = errors.ToList() };
}

public interface IAuthService
{
    Task<AuthResult> RegisterAsync(RegisterDto dto);
    Task<AuthResult> LoginAsync(LoginDto dto);
}