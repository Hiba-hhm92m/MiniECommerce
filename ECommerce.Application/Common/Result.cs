namespace ECommerce.Application.Common;

public enum ResultStatus { Success, Invalid, NotFound, Conflict }

public class Result<T>
{
    public ResultStatus Status { get; private init; }
    public T? Value { get; private init; }
    public IReadOnlyList<string> Errors { get; private init; } = Array.Empty<string>();

    public bool Succeeded => Status == ResultStatus.Success;

    public static Result<T> Ok(T value) =>
        new() { Status = ResultStatus.Success, Value = value };

    public static Result<T> Invalid(params string[] errors) =>
        new() { Status = ResultStatus.Invalid, Errors = errors };

    public static Result<T> NotFound(params string[] errors) =>
        new() { Status = ResultStatus.NotFound, Errors = errors };

    public static Result<T> Conflict(params string[] errors) =>
        new() { Status = ResultStatus.Conflict, Errors = errors };
}