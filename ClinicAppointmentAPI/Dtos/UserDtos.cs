using System.ComponentModel.DataAnnotations;
using ClinicAppointmentAPI.Models;

namespace ClinicAppointmentAPI.Dtos;

public class UserResponse
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public int? PatientId { get; set; }
    public string? PatientName { get; set; }
}

public class UpdateUserRoleRequest
{
    [Required]
    public UserRole Role { get; set; }
}
