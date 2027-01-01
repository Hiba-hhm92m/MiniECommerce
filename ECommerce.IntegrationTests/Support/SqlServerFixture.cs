using ECommerce.Infrastructure.Data;
using Microsoft.Data.SqlClient;
using Respawn;
using Respawn.Graph;

namespace ECommerce.IntegrationTests.Support;

public sealed class SqlServerFixture : IAsyncLifetime
{
    private readonly TestDatabase _database = new();
    private Respawner _respawner = null!;

    public async Task InitializeAsync()
    {
        await _database.CreateAsync();
        await using var connection = new SqlConnection(_database.ConnectionString);
        await connection.OpenAsync();
        _respawner = await Respawner.CreateAsync(connection, new RespawnerOptions
        {
            DbAdapter = DbAdapter.SqlServer,
            // keep the migration history and the categories that the migration seeds
            TablesToIgnore = [new Table("__EFMigrationsHistory"), new Table("Categories")]
        });
    }

    public Task DisposeAsync() => _database.DropAsync();

    public async Task ResetAsync() 
    {
        await using var connection = new SqlConnection(_database.ConnectionString);
        await connection.OpenAsync();
        await _respawner.ResetAsync(connection);
    }

    public AppDbContext CreateContext() => _database.CreateContext();
}

[CollectionDefinition(Name)]
public class DatabaseCollection : ICollectionFixture<SqlServerFixture>
{
    public const string Name = "Database";
}