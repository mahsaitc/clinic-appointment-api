using ClinicAppointmentAPI.Data;
using ClinicAppointmentAPI.Dtos;
using ClinicAppointmentAPI.Models;
using ClinicAppointmentAPI.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClinicAppointmentAPI.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly TokenService _tokens;

    public AuthController(ApplicationDbContext db, TokenService tokens)
    {
        _db = db;
        _tokens = tokens;
    }

    // POST /api/auth/register
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        var exists = await _db.Users.AnyAsync(u => u.Username == request.Username);
        if (exists)
            return Conflict(new { message = "Username already taken." });

        var passwordHash = PasswordHasher.Hash(request.Password);

        var user = new User
        {
            Username = request.Username,
            PasswordHash = passwordHash,
            Role = request.Role
        };

        // Patient-role users get a linked Patient profile so they can own appointments.
        if (request.Role == UserRole.Patient)
        {
            var patient = new Patient
            {
                FullName = request.FullName ?? request.Username,
                PhoneNumber = request.PhoneNumber ?? string.Empty,
                PasswordHash = passwordHash
            };
            _db.Patients.Add(patient);
            await _db.SaveChangesAsync();
            user.PatientId = patient.Id;
        }

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var (token, expiresAt) = _tokens.CreateToken(user);
        return Ok(new AuthResponse
        {
            Token = token,
            Username = user.Username,
            Role = user.Role.ToString(),
            ExpiresAt = expiresAt
        });
    }

    // POST /api/auth/login
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Username == request.Username);
        if (user is null || !PasswordHasher.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid username or password." });

        var (token, expiresAt) = _tokens.CreateToken(user);
        return Ok(new AuthResponse
        {
            Token = token,
            Username = user.Username,
            Role = user.Role.ToString(),
            ExpiresAt = expiresAt
        });
    }
}
