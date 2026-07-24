using ClinicAppointmentAPI.Data;
using ClinicAppointmentAPI.Dtos;
using ClinicAppointmentAPI.Models;
using ClinicAppointmentAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClinicAppointmentAPI.Controllers;

[ApiController]
[Route("api/patients")]
[Authorize]
public class PatientsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public PatientsController(ApplicationDbContext db) => _db = db;

    // GET /api/patients
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PatientResponse>>> GetAll()
    {
        var patients = await _db.Patients
            .OrderBy(p => p.FullName)
            .Select(p => PatientResponse.From(p))
            .ToListAsync();
        return Ok(patients);
    }

    // GET /api/patients/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PatientResponse>> GetById(int id)
    {
        var patient = await _db.Patients.FindAsync(id);
        return patient is null ? NotFound() : Ok(PatientResponse.From(patient));
    }

    // POST /api/patients
    [HttpPost]
    public async Task<ActionResult<PatientResponse>> Create(PatientRequest request)
    {
        var patient = new Patient
        {
            FullName = request.FullName,
            PhoneNumber = request.PhoneNumber,
            PasswordHash = string.IsNullOrEmpty(request.Password)
                ? string.Empty
                : PasswordHasher.Hash(request.Password)
        };
        _db.Patients.Add(patient);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = patient.Id }, PatientResponse.From(patient));
    }

    // PUT /api/patients/{id}
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PatientResponse>> Update(int id, PatientRequest request)
    {
        var patient = await _db.Patients.FindAsync(id);
        if (patient is null) return NotFound();

        patient.FullName = request.FullName;
        patient.PhoneNumber = request.PhoneNumber;
        if (!string.IsNullOrEmpty(request.Password))
            patient.PasswordHash = PasswordHasher.Hash(request.Password);

        await _db.SaveChangesAsync();
        return Ok(PatientResponse.From(patient));
    }

    // DELETE /api/patients/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var patient = await _db.Patients.FindAsync(id);
        if (patient is null) return NotFound();

        _db.Patients.Remove(patient);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
