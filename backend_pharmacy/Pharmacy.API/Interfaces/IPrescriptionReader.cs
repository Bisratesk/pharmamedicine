namespace Pharmacy.API.Interfaces;

public record PrescriptionReadResult(string Text, IReadOnlyList<string> Medicines);

public interface IPrescriptionReader
{
    Task<PrescriptionReadResult> ReadAsync(string imagePath);
}