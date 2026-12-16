using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using ECommerce.Application.Common;
using Microsoft.AspNetCore.Mvc;

namespace ECommerce.Api.Controllers;

public abstract class ApiControllerBase : ControllerBase
{
    // "sub" is the claim name we put in the token (MapInboundClaims = false keeps it)
    protected string CurrentUserId =>
        User.FindFirstValue(JwtRegisteredClaimNames.Sub)
        ?? throw new InvalidOperationException("The token has no user id claim.");

    protected ActionResult Failure<T>(Result<T> result) => result.Status switch
    {
        ResultStatus.NotFound => NotFound(new { errors = result.Errors }),
        ResultStatus.Conflict => Conflict(new { errors = result.Errors }),
        _ => BadRequest(new { errors = result.Errors })
    };
}