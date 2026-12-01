using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Pharmacy.API.Data;
using Pharmacy.API.DTOs;
using Pharmacy.API.Interfaces;
using Pharmacy.API.Models;

namespace Pharmacy.API.Controllers;

[ApiController]
[Authorize]
[Route("api/prescriptions")]
public class PrescriptionsController : ControllerBase
{
    private const long MaxBytes = 5 * 1024 * 1024; // 5 MB

    private readonly ApplicationDbContext _db;
    private readonly IPrescriptionReader _reader;
    private readonly IWebHostEnvironment _env;

    public PrescriptionsController(
        ApplicationDbContext db,
        IPrescriptionReader reader,
        IWebHostEnvironment env)
    {
        _db = db;
        _reader = reader;
        _env = env;
    }

    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private string Folder => Path.Combine(_env.ContentRootPath, "Uploads", "prescriptions");

    // ---------- 1. Upload ----------
    [HttpPost]
    [Authorize(Roles = "Customer")]
    [RequestSizeLimit(6_000_000)]
    public async Task<IActionResult> Upload(IFormFile? file)
    {
        if (file is null || file.Length == 0)
            return BadRequest(new { message = "Choose an image file to upload." });

        if (file.Length > MaxBytes)
            return BadRequest(new { message = "The image must be 5 MB or smaller." });

        await using var input = file.OpenReadStream();

        // Look at the first bytes to see what the file REALLY is
        var header = new byte[12];
        var read = await input.ReadAsync(header.AsMemory(0, header.Length));
        var type = DetectType(header, read);

        if (type is null)
            return BadRequest(new { message = "Only JPG, PNG or WebP images are allowed." });

        input.Seek(0, SeekOrigin.Begin);

        // Save under a random name we choose, never the client's file name
        Directory.CreateDirectory(Folder);
        var storedName = $"{Guid.NewGuid():N}{type.Value.Extension}";
        var fullPath = Path.Combine(Folder, storedName);

        await using (var output = System.IO.File.Create(fullPath))
        {
            await input.CopyToAsync(output);
        }

        try
        {
            var result = await _reader.ReadAsync(fullPath);
            var medicines = result.Medicines;

            var original = Path.GetFileName(file.FileName);
            if (string.IsNullOrWhiteSpace(original)) original = "prescription";
            if (original.Length > 150) original = original[..150];

            var prescription = new PrescriptionEntity
            {
                UserId = UserId,
                StoredFileName = storedName,
                OriginalFileName = original,
                ContentType = type.Value.ContentType,
                SizeBytes = file.Length,
                ExtractedMedicines = string.Join(", ", medicines)
            };

            _db.Prescriptions.Add(prescription);
            await _db.SaveChangesAsync();

            return StatusCode(201, new PrescriptionResultDto
            {
                Id = prescription.Id,
                Medicines = medicines.ToList(),
                RawText = result.Text,
                UploadedAt = DateTime.SpecifyKind(prescription.UploadedAt, DateTimeKind.Utc)
            });
        }
        catch
        {
            // Don't leave an orphan file behind if reading or saving failed
            if (System.IO.File.Exists(fullPath))
                System.IO.File.Delete(fullPath);
            throw;
        }
    }

    // ---------- 2. Get the image back ----------
    [HttpGet("{id:int}/image")]
    [Authorize(Roles = "Customer,Admin")]
    public async Task<IActionResult> GetImage(int id)
    {
        var prescription = await _db.Prescriptions.AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id);

        if (prescription is null)
            return NotFound(new { message = "Prescription not found." });

        if (!User.IsInRole("Admin") && prescription.UserId != UserId)
            return StatusCode(403, new { message = "This is not your prescription." });

        var path = Path.Combine(Folder, prescription.StoredFileName);
        if (!System.IO.File.Exists(path))
            return NotFound(new { message = "The image file is missing." });

        return PhysicalFile(path, prescription.ContentType);
    }

    // Identify the file by its first bytes ("magic numbers"), not by its name
    private static (string Extension, string ContentType)? DetectType(byte[] h, int length)
    {
        if (length >= 3 && h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF)
            return (".jpg", "image/jpeg");

        if (length >= 8 && h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47)
            return (".png", "image/png");

        if (length >= 12 && h[0] == 0x52 && h[1] == 0x49 && h[2] == 0x46 && h[3] == 0x46
                         && h[8] == 0x57 && h[9] == 0x45 && h[10] == 0x42 && h[11] == 0x50)
            return (".webp", "image/webp");

        return null;
    }
}