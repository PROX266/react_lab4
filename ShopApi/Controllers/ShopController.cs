using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ShopApi.Data;
using ShopApi.Models;

namespace ShopApi.Controllers;

[ApiController]
[Route("api")]
public class ShopController : ControllerBase
{
    private readonly AppDbContext _db;

    public ShopController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("services")]
    public async Task<IActionResult> GetServices([FromQuery] string? category, [FromQuery] decimal? maxPrice)
    {
        var query = _db.Services
            .Include(s => s.Reviews)
                .ThenInclude(r => r.User)
            .AsQueryable();

        if (!string.IsNullOrEmpty(category) && category != "Все")
            query = query.Where(s => s.Category == category);

        if (maxPrice.HasValue && maxPrice > 0)
            query = query.Where(s => s.Price <= maxPrice.Value);

        var services = await query.Select(s => new
        {
            s.Id,
            s.Name,
            s.Description,
            s.Category,
            s.DurationMinutes,
            s.Price,
            Reviews = s.Reviews.Select(r => new
            {
                r.Id,
                AuthorName = r.User != null ? r.User.FullName : "Пользователь",
                r.Rating,
                r.Comment,
                r.CreatedAt
            }).ToList()
        }).ToListAsync();

        return Ok(services);
    }

    public record RegisterRequest(string FullName, string Email, string Password, string Phone);
    public record LoginRequest(string Email, string Password);

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.FullName) || string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(new { message = "Заполните все обязательные поля" });

        if (await _db.Users.AnyAsync(u => u.Email == req.Email))
            return BadRequest(new { message = "Пользователь с таким email уже существует" });

        var user = new User
        {
            FullName = req.FullName,
            Email = req.Email,
            Password = req.Password,
            Phone = req.Phone ?? "",
            DefaultAddress = "",
            RoleId = 1
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(new { user.Id, user.FullName, user.Email, user.Phone, user.DefaultAddress, Role = "User" });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var user = await _db.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == req.Email && u.Password == req.Password);

        if (user == null)
            return Unauthorized(new { message = "Неверный email или пароль" });

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Phone,
            user.DefaultAddress,
            Role = user.Role?.Name ?? "User"
        });
    }

    [HttpGet("cart/{userId}")]
    public async Task<IActionResult> GetCart(int userId)
    {
        var items = await _db.CartItems
            .Include(c => c.Service)
            .Where(c => c.UserId == userId)
            .Select(c => new
            {
                c.Id,
                c.ServiceId,
                ServiceName = c.Service!.Name,
                Category = c.Service.Category,
                Price = c.Service.Price,
                c.Quantity
            }).ToListAsync();

        return Ok(items);
    }

    public record AddCartRequest(int UserId, int ServiceId);

    [HttpPost("cart")]
    public async Task<IActionResult> AddToCart([FromBody] AddCartRequest req)
    {
        var existing = await _db.CartItems
            .FirstOrDefaultAsync(c => c.UserId == req.UserId && c.ServiceId == req.ServiceId);

        if (existing != null)
        {
            existing.Quantity += 1;
        }
        else
        {
            _db.CartItems.Add(new CartItem { UserId = req.UserId, ServiceId = req.ServiceId, Quantity = 1 });
        }

        await _db.SaveChangesAsync();
        return Ok(new { message = "Товар добавлен в корзину" });
    }

    [HttpDelete("cart/{cartItemId}")]
    public async Task<IActionResult> RemoveFromCart(int cartItemId)
    {
        var item = await _db.CartItems.FindAsync(cartItemId);
        if (item == null) return NotFound();

        _db.CartItems.Remove(item);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Товар удалён из корзины" });
    }

    public record CheckoutRequest(int UserId, string DeliveryAddress, string DeliveryDate, string SteamLink);

    [HttpPost("checkout")]
    public async Task<IActionResult> Checkout([FromBody] CheckoutRequest req)
      {
      var cartItems = await _db.CartItems
      .Include(c => c.Service)
      .Where(c => c.UserId == req.UserId)
      .ToListAsync();

      if (cartItems.Count == 0)
        return BadRequest(new { message = "Корзина пуста" });

      bool needsPhysicalDelivery = cartItems.Any(c =>
        c.Service != null &&
        (c.Service.Category == "Коллекционные издания" || c.Service.Category == "Фигурки"));

      bool hasSteamGift = cartItems.Any(c =>
        c.Service != null && c.Service.Category == "Гифты");

      if (needsPhysicalDelivery)
      {
      if (string.IsNullOrWhiteSpace(req.DeliveryAddress) || string.IsNullOrWhiteSpace(req.DeliveryDate))
        return BadRequest(new { message = "Для фигурок и коллекционных изданий укажите адрес и дату доставки" });

      if (DateTime.TryParse(req.DeliveryDate, out var parsedDate) && parsedDate.Date < DateTime.Today)
        return BadRequest(new { message = "Дата доставки не может быть в прошлом" });
      }

      if (hasSteamGift && string.IsNullOrWhiteSpace(req.SteamLink))
      {
        return BadRequest(new { message = "Для Steam гифта укажите ссылку на профиль Steam или код быстрого приглашения" });
      }

      string finalAddress = needsPhysicalDelivery
            ? req.DeliveryAddress
            : (hasSteamGift ? $"Steam: {req.SteamLink}" : "Цифровая доставка (Email)");

      if (needsPhysicalDelivery && hasSteamGift)
      {
        finalAddress = $"{req.DeliveryAddress} | Steam: {req.SteamLink}";
      }

      string finalDate = needsPhysicalDelivery ? req.DeliveryDate : DateTime.Today.ToString("yyyy-MM-dd");

      foreach (var item in cartItems)
      {
        var appointment = new Appointment
        {
        UserId = req.UserId,
        ServiceId = item.ServiceId,
        Quantity = item.Quantity,
        DeliveryAddress = finalAddress,
        DeliveryDate = finalDate,
        Status = "Оформлен"
        };

        _db.Appointments.Add(appointment);
        await _db.SaveChangesAsync();

        _db.Payments.Add(new Payment
        {
        AppointmentId = appointment.Id,
        Amount = (item.Service?.Price ?? 0) * item.Quantity,
        Status = "Paid"
        });
      }

      _db.CartItems.RemoveRange(cartItems);
      await _db.SaveChangesAsync();

      return Ok(new { message = "Заказ успешно оформлен!" });
    }

    public record AddReviewRequest(int ServiceId, int UserId, int Rating, string Comment);

    [HttpPost("reviews")]
    public async Task<IActionResult> AddReview([FromBody] AddReviewRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Comment) || req.Rating < 1 || req.Rating > 5)
            return BadRequest(new { message = "Укажите оценку от 1 до 5 и текст отзыва" });

        var review = new Review
        {
            ServiceId = req.ServiceId,
            UserId = req.UserId,
            Rating = req.Rating,
            Comment = req.Comment
        };

        _db.Reviews.Add(review);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Отзыв успешно добавлен" });
    }

    [HttpGet("appointments/{userId}")]
    public async Task<IActionResult> GetUserAppointments(int userId)
    {
        var list = await _db.Appointments
            .Include(a => a.Service)
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new
            {
                a.Id,
                ServiceName = a.Service!.Name,
                a.Quantity,
                Total = a.Service.Price * a.Quantity,
                a.DeliveryAddress,
                a.DeliveryDate,
                a.Status
            })
            .ToListAsync();

        return Ok(list);
    }

    public record UpdateProfileRequest(string FullName, string Email, string Phone, string DefaultAddress);

    [HttpPut("profile/{userId}")]
    public async Task<IActionResult> UpdateProfile(int userId, [FromBody] UpdateProfileRequest req)
    {
        var user = await _db.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null) return NotFound(new { message = "Пользователь не найден" });

        user.FullName = req.FullName;
        user.Email = req.Email;
        user.Phone = req.Phone;
        user.DefaultAddress = req.DefaultAddress;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Phone,
            user.DefaultAddress,
            Role = user.Role?.Name ?? "User"
        });
    }

    public record ChangePasswordRequest(string OldPassword, string NewPassword);

    [HttpPut("profile/{userId}/password")]
    public async Task<IActionResult> ChangePassword(int userId, [FromBody] ChangePasswordRequest req)
    {
        var user = await _db.Users.FindAsync(userId);
        if (user == null) return NotFound(new { message = "Пользователь не найден" });

        if (user.Password != req.OldPassword)
            return BadRequest(new { message = "Старый пароль указан неверно" });

        if (string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 4)
            return BadRequest(new { message = "Новый пароль должен быть не короче 4 символов" });

        user.Password = req.NewPassword;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Пароль успешно изменён" });
    }
}