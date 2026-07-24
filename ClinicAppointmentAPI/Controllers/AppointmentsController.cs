using System.Security.Claims;
using ClinicAppointmentAPI.Data;
using ClinicAppointmentAPI.Dtos;
using ClinicAppointmentAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClinicAppointmentAPI.Controllers;

[ApiController]
[Route("api/appointments")]
[Authorize]
public class AppointmentsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public AppointmentsController(ApplicationDbContext db) => _db = db;

    private bool IsPatient => User.IsInRole(nameof(UserRole.Patient));
    private int? PatientId =>
        int.TryParse(User.FindFirstValue("patientId"), out var id) ? id : null;

    // GET /api/appointments — patients see their own; staff see all.
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AppointmentResponse>>> GetAll()
    {
        var query = _db.Appointments.Include(a => a.Doctor).AsQueryable();

        if (IsPatient)
        {
            if (PatientId is not int pid)
                return Forbid();
            query = query.Where(a => a.PatientId == pid);
        }

        var items = await query
            .OrderBy(a => a.StartTime)
            .Select(a => AppointmentResponse.From(a))
            .ToListAsync();

        return Ok(items);
    }

    // GET /api/appointments/all — every appointment across all patients (Admin only).
    [HttpGet("all")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<AppointmentResponse>>> GetAllForAdmin()
    {
        var items = await _db.Appointments
            .Include(a => a.Doctor)
            .Include(a => a.Patient)
            .OrderBy(a => a.StartTime)
            .Select(a => AppointmentResponse.From(a))
            .ToListAsync();

        return Ok(items);
    }

    // POST /api/appointments — create; 409 on doctor time-slot overlap.
    [HttpPost]
    public async Task<ActionResult<AppointmentResponse>> Create(CreateAppointmentRequest request)
    {
        if (request.EndTime <= request.StartTime)
            return BadRequest(new { message = "EndTime must be after StartTime." });

        // Resolve the owning patient.
        int patientId;
        if (IsPatient)
        {
            if (PatientId is not int pid)
                return Forbid();
            patientId = pid;
        }
        else
        {
            if (request.PatientId is not int pid)
                return BadRequest(new { message = "PatientId is required for staff bookings." });
            patientId = pid;
        }

        if (!await _db.Patients.AnyAsync(p => p.Id == patientId))
            return BadRequest(new { message = "Patient not found." });

        if (!await _db.Doctors.AnyAsync(d => d.Id == request.DoctorId))
            return BadRequest(new { message = "Doctor not found." });

        // Conflict: same doctor, active status, overlapping time range.
        bool overlaps = await _db.Appointments.AnyAsync(a =>
            a.DoctorId == request.DoctorId &&
            (a.Status == AppointmentStatus.Pending || a.Status == AppointmentStatus.Confirmed) &&
            a.StartTime < request.EndTime &&
            a.EndTime > request.StartTime);

        if (overlaps)
            return Conflict(new { message = "The selected time slot is already booked for this doctor." });

        var appointment = new Appointment
        {
            PatientId = patientId,
            DoctorId = request.DoctorId,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            Status = AppointmentStatus.Pending
        };

        _db.Appointments.Add(appointment);
        await _db.SaveChangesAsync();

        // Reload doctor for the response name.
        await _db.Entry(appointment).Reference(a => a.Doctor).LoadAsync();

        return CreatedAtAction(nameof(GetAll), new { id = appointment.Id },
            AppointmentResponse.From(appointment));
    }

    // PUT /api/appointments/{id} — update status.
    [HttpPut("{id:int}")]
    public async Task<ActionResult<AppointmentResponse>> UpdateStatus(int id, UpdateAppointmentRequest request)
    {
        var appointment = await _db.Appointments.Include(a => a.Doctor)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (appointment is null)
            return NotFound();

        if (IsPatient && appointment.PatientId != PatientId)
            return Forbid();

        appointment.Status = request.Status;
        await _db.SaveChangesAsync();

        return Ok(AppointmentResponse.From(appointment));
    }

    // DELETE /api/appointments/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var appointment = await _db.Appointments.FindAsync(id);
        if (appointment is null)
            return NotFound();

        if (IsPatient && appointment.PatientId != PatientId)
            return Forbid();

        _db.Appointments.Remove(appointment);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
