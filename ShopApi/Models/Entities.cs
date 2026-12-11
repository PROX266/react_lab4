using System.ComponentModel.DataAnnotations;

namespace ShopApi.Models;

public class Role
{
    public int Id { get; set; }
    [Required]
    public string Name { get; set; } = string.Empty;
}

public class User
{
    public int Id { get; set; }
    [Required]
    public string FullName { get; set; } = string.Empty;
    [Required]
    public string Email { get; set; } = string.Empty;
    [Required]
    public string Password { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string DefaultAddress { get; set; } = string.Empty;
    public int RoleId { get; set; } = 1;
    public Role? Role { get; set; }
}

public class Service
{
    public int Id { get; set; }
    [Required]
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = "Ключи";
    public int DurationMinutes { get; set; }
    public decimal Price { get; set; }
    public List<Review> Reviews { get; set; } = new();
}

public class CartItem
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public int ServiceId { get; set; }
    public Service? Service { get; set; }
    public int Quantity { get; set; } = 1;
}

public class Review
{
    public int Id { get; set; }
    public int ServiceId { get; set; }
    public Service? Service { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public int Rating { get; set; }
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Appointment
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public int ServiceId { get; set; }
    public Service? Service { get; set; }
    public int Quantity { get; set; } = 1;
    public string DeliveryAddress { get; set; } = string.Empty;
    public string DeliveryDate { get; set; } = string.Empty;
    public string Status { get; set; } = "Оформлен";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Payment
{
    public int Id { get; set; }
    public int AppointmentId { get; set; }
    public Appointment? Appointment { get; set; }
    public decimal Amount { get; set; }
    public string Status { get; set; } = "Paid";
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
}