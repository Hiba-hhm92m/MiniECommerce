using ECommerce.Application.DTOs;
using ECommerce.Application.Interfaces;
using ECommerce.Domain.Constants;
using ECommerce.Infrastructure.Auth;
using ECommerce.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;

namespace ECommerce.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _users;
    private readonly JwtTokenService _tokens;

    public AuthService(UserManager<ApplicationUser> users, JwtTokenService tokens)
    {
        _users = users;
        _tokens = tokens;
    }

    public async Task<AuthResult> RegisterAsync(RegisterDto dto)
    {
        var user = new ApplicationUser
        {
            UserName = dto.Email,
            Email = dto.Email,
            FirstName = dto.FirstName,
            LastName = dto.LastName
        };

        var result = await _users.CreateAsync(user, dto.Password);
        if (!result.Succeeded)
            return AuthResult.Failure(result.Errors.Select(e => e.Description));

        await _users.AddToRoleAsync(user, Roles.Customer);
        return AuthResult.Success(await BuildResponseAsync(user));
    }

    public async Task<AuthResult> LoginAsync(LoginDto dto)
    {
        var user = await _users.FindByEmailAsync(dto.Email);

        // Same message for "no such user" and "wrong password" so attackers
        // can't discover which emails are registered.
        if (user is null || !await _users.CheckPasswordAsync(user, dto.Password))
            return AuthResult.Failure(new[] { "Invalid email or password." });

        return AuthResult.Success(await BuildResponseAsync(user));
    }

    private async Task<AuthResponseDto> BuildResponseAsync(ApplicationUser user)
    {
        var roles = (await _users.GetRolesAsync(user)).ToList();
        var (token, expiresAt) = _tokens.CreateToken(user, roles);
        return new AuthResponseDto(token, expiresAt, user.Email!,
            $"{user.FirstName} {user.LastName}".Trim(), roles);
    }
}