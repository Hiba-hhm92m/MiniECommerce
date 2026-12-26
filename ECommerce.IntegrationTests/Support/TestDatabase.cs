using ECommerce.Infrastructure.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.IntegrationTests.Support;

public sealed class TestDatabase
{
    public string DatabaseName { get; } = $"ECommerce_Test_{Guid.NewGuid():N}";
    public string ConnectionString { get; }

    public TestDatabase()
    {
        ConnectionString = new SqlConnectionStringBuilder(TestSettings.ServerConnection)
        {
            InitialCatalog = DatabaseName
        }.ConnectionString;
    }

    public AppDbContext CreateContext() =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(ConnectionString).Options);

    public async Task CreateAsync()
    {
        await using var db = CreateContext();
        await db.Database.MigrateAsync();      // the real migrations: this tests them too
    }

    public async Task DropAsync()
    {
        SqlConnection.ClearAllPools();         // release pooled connections that would block the drop

        await using var connection = new SqlConnection(TestSettings.ServerConnection);
        await connection.OpenAsync();

        await using var command = connection.CreateCommand();
        command.CommandText =
            $"ALTER DATABASE [{DatabaseName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{DatabaseName}];";
        await command.ExecuteNonQueryAsync();
    }
}