using System.Security.Claims;
using ClinicAppointmentAPI.Data;
using ClinicAppointmentAPI.Dtos;
using ClinicAppointmentAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClinicAppointmentAPI.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = "Admin")]
public class UsersController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public UsersController(ApplicationDbContext db) => _db = db;

    private int? CurrentUserId =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    // GET /api/users — list users with their linked patient (if any).
    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserResponse>>> GetAll()
    {
        // Left-join users to patients on User.PatientId.
        var users = await (
            from u in _db.Users
            join p in _db.Patients on u.PatientId equals p.Id into pj
            from p in pj.DefaultIfEmpty()
            orderby u.Username
            select new UserResponse
            {
                Id = u.Id,
                Username = u.Username,
                Role = u.Role.ToString(),
                PatientId = u.PatientId,
                PatientName = p != null ? p.FullName : null
            }).ToListAsync();

        return Ok(users);
    }

    // PUT /api/users/{id}/role — change a user's role.
    [HttpPut("{id:int}/role")]
    public async Task<ActionResult<UserResponse>> UpdateRole(int id, UpdateUserRoleRequest request)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();

        // Prevent an admin from demoting their own account (lock-out guard).
        if (id == CurrentUserId && request.Role != UserRole.Admin)
            return Conflict(new { message = "You cannot change your own admin role." });

        user.Role = request.Role;
        await _db.SaveChangesAsync();

        string? patientName = user.PatientId is int pid
            ? (await _db.Patients.FindAsync(pid))?.FullName
            : null;

        return Ok(new UserResponse
        {
            Id = user.Id,
            Username = user.Username,
            Role = user.Role.ToString(),
            PatientId = user.PatientId,
            PatientName = patientName
        });
    }

    // DELETE /api/users/{id} — blocks deletion when the linked patient has appointments.
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();

        if (id == CurrentUserId)
            return Conflict(new { message = "You cannot delete your own account." });

        if (user.PatientId is int patientId)
        {
            int appointmentCount = await _db.Appointments.CountAsync(a => a.PatientId == patientId);
            if (appointmentCount > 0)
                return Conflict(new
                {
                    message =
                        $"Cannot delete this user: the linked patient has {appointmentCount} appointment(s). " +
                        "Remove those appointments first."
                });

            // No appointments — remove the linked patient profile too.
            var patient = await _db.Patients.FindAsync(patientId);
            if (patient is not null) _db.Patients.Remove(patient);
        }

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
