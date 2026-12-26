namespace ECommerce.IntegrationTests.Support;

public static class TestSettings
{
    public static string ServerConnection =>
        Environment.GetEnvironmentVariable("TEST_SQL_CONNECTION")
        ?? @"Server=(localdb)\MSSQLLocalDB;Database=master;Trusted_Connection=True;TrustServerCertificate=True";
}