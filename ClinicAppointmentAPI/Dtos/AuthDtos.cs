using System.ComponentModel.DataAnnotations;
using ClinicAppointmentAPI.Models;

namespace ClinicAppointmentAPI.Dtos;

public class RegisterRequest
{
    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    [MinLength(6)]
    public string Password { get; set; } = string.Empty;

    // Optional; defaults to Patient when omitted.
    public UserRole Role { get; set; } = UserRole.Patient;

    // Used to build the Patient profile when registering a Patient-role user.
    public string? FullName { get; set; }
    public string? PhoneNumber { get; set; }
}

public class LoginRequest
{
    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
}
