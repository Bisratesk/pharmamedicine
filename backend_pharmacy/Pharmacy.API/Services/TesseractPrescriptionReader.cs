using Microsoft.EntityFrameworkCore;
using Pharmacy.API.Data;
using Pharmacy.API.Interfaces;
using Pharmacy.API.Models;
using Tesseract;

namespace Pharmacy.API.Services;

public class TesseractPrescriptionReader : IPrescriptionReader
{
    private readonly ApplicationDbContext _db;

    public TesseractPrescriptionReader(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<PrescriptionReadResult> ReadAsync(string imagePath)
    {
        // 1. Read the text off the image (CPU work, so keep it off the request thread)
        var text = await Task.Run(() => ExtractText(imagePath));

        // 2. Medicines a customer can actually find: names in Approved pharmacies
        var known = await _db.StockItems.AsNoTracking()
            .Where(s => s.Pharmacy.Status == PharmacyStatus.Approved)
            .Select(s => s.MedicineName)
            .Distinct()
            .ToListAsync();

        // 3. Compare the text with those names
        return new PrescriptionReadResult(text.Trim(), Match(text, known));
    }

    private static string ExtractText(string imagePath)
    {
        var dataPath = Path.Combine(AppContext.BaseDirectory, "tessdata");

        using var engine = new TesseractEngine(dataPath, "eng", EngineMode.Default);
        using var image = Pix.LoadFromFile(imagePath);
        using var page = engine.Process(image);
        return page.GetText();
    }

    private static IReadOnlyList<string> Match(string text, List<string> knownNames)
    {
        // Words in the prescription: letters only, lowercase, 4+ characters
        var words = System.Text.RegularExpressions.Regex
            .Split(text.ToLowerInvariant(), "[^a-z]+")
            .Where(w => w.Length >= 4)
            .Distinct()
            .ToList();

        var found = new List<string>();

        // "Paracetamol 500mg" and "Paracetamol Syrup" both become "paracetamol"
        foreach (var baseName in knownNames.Select(BaseName).Distinct())
        {
            // Longer names get more room for OCR mistakes
            var allowed = baseName.Length >= 8 ? 2 : baseName.Length >= 5 ? 1 : 0;

            var hit = words.Any(w =>
                Math.Abs(w.Length - baseName.Length) <= allowed &&
                Distance(w, baseName) <= allowed);

            if (hit)
                found.Add(char.ToUpperInvariant(baseName[0]) + baseName[1..]);
        }

        return found.OrderBy(n => n).ToList();
    }

    // First word made of letters, 4+ characters ("Paracetamol 500mg" -> "paracetamol")
    private static string BaseName(string name)
    {
        var first = System.Text.RegularExpressions.Regex
            .Split(name.ToLowerInvariant(), "[^a-z]+")
            .FirstOrDefault(w => w.Length >= 4);

        return first ?? name.ToLowerInvariant();
    }

    // Levenshtein distance: how many single-letter edits turn a into b
    private static int Distance(string a, string b)
    {
        var d = new int[a.Length + 1, b.Length + 1];

        for (var i = 0; i <= a.Length; i++) d[i, 0] = i;
        for (var j = 0; j <= b.Length; j++) d[0, j] = j;

        for (var i = 1; i <= a.Length; i++)
        {
            for (var j = 1; j <= b.Length; j++)
            {
                var cost = a[i - 1] == b[j - 1] ? 0 : 1;
                d[i, j] = Math.Min(
                    Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1),
                    d[i - 1, j - 1] + cost);
            }
        }

        return d[a.Length, b.Length];
    }
}