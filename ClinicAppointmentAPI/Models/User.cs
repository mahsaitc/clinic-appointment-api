namespace ClinicAppointmentAPI.Models;

public enum UserRole
{
    Patient,
    Doctor,
    Admin
}

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Patient;

    // Links a Patient-role login to its domain Patient profile. Null for Doctor/Admin.
    public int? PatientId { get; set; }
}
