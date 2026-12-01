namespace Pharmacy.API.DTOs;

public class PrescriptionResultDto
{
    public int Id { get; set; }
    public List<string> Medicines { get; set; } = new();
    public string RawText { get; set; } = string.Empty;
    public DateTime UploadedAt { get; set; }
}