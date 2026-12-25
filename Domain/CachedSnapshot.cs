namespace Domain;

/// <summary>
/// Durable Stale-While-Revalidate (SWR) snapshot store in PostgreSQL / SQLite
/// so public & discovery endpoints always return Last-Known-Good data even during upstream API outages.
/// </summary>
public class CachedSnapshot
{
    public string Key { get; set; } = string.Empty;
    public string PayloadJson { get; set; } = string.Empty;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
