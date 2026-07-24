using ClinicAppointmentAPI.Data;
using ClinicAppointmentAPI.Dtos;
using ClinicAppointmentAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClinicAppointmentAPI.Controllers;

[ApiController]
[Route("api/doctors")]
[Authorize] // any authenticated user can read
public class DoctorsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public DoctorsController(ApplicationDbContext db) => _db = db;

    // GET /api/doctors
    [HttpGet]
    public async Task<ActionResult<IEnumerable<DoctorResponse>>> GetAll()
    {
        var doctors = await _db.Doctors
            .OrderBy(d => d.FullName)
            .Select(d => DoctorResponse.From(d))
            .ToListAsync();
        return Ok(doctors);
    }

    // GET /api/doctors/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<DoctorResponse>> GetById(int id)
    {
        var doctor = await _db.Doctors.FindAsync(id);
        return doctor is null ? NotFound() : Ok(DoctorResponse.From(doctor));
    }

    // POST /api/doctors (Admin only)
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<DoctorResponse>> Create(DoctorRequest request)
    {
        var doctor = new Doctor { FullName = request.FullName, Specialty = request.Specialty };
        _db.Doctors.Add(doctor);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = doctor.Id }, DoctorResponse.From(doctor));
    }

    // PUT /api/doctors/{id} (Admin only)
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<DoctorResponse>> Update(int id, DoctorRequest request)
    {
        var doctor = await _db.Doctors.FindAsync(id);
        if (doctor is null) return NotFound();

        doctor.FullName = request.FullName;
        doctor.Specialty = request.Specialty;
        await _db.SaveChangesAsync();
        return Ok(DoctorResponse.From(doctor));
    }

    // DELETE /api/doctors/{id} (Admin only)
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var doctor = await _db.Doctors.FindAsync(id);
        if (doctor is null) return NotFound();

        _db.Doctors.Remove(doctor);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
