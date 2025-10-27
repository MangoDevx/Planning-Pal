using System.Net;
using Hangfire;
using Hangfire.SQLite;
using Lib.Net.Http.WebPush;
using Lib.Net.Http.WebPush.Authentication;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using NodaTime;
using brevo_csharp.Api;
using brevo_csharp.Client;
using PlanningPalBackend;
using PlanningPalBackend.Hubs;
using PlanningPalBackend.Models;
using PlanningPalBackend.Services;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => { o.Listen(IPAddress.Loopback, 5055, lo => lo.UseHttps()); });

// Configure my DB and other services
var connectionString = builder.Configuration["Db:ConnectionString"];
builder.Services.AddDbContextFactory<AppDb>(o => o.UseSqlite(connectionString));

builder.Services.AddHangfire(configuration =>
{
    configuration
        .UseSimpleAssemblyNameTypeSerializer()
        .UseRecommendedSerializerSettings()
        .UseSQLiteStorage("Filename=hangfire.db;", new SQLiteStorageOptions
        {
            QueuePollInterval = TimeSpan.FromMinutes(1)
        });
});

builder.Services.AddHangfireServer(options =>
{
    options.ServerName = $"planningpal-{Environment.MachineName}-{Environment.ProcessId}";
    options.WorkerCount = Math.Max(Environment.ProcessorCount * 5, 20);
    options.SchedulePollingInterval = TimeSpan.FromSeconds(5);
    options.Queues = new[] { "reminders", "default" };
    options.ShutdownTimeout = TimeSpan.FromSeconds(15);
});

builder.Services.AddSingleton<IBackgroundTaskQueue, BackgroundTaskQueue>();
builder.Services.AddHostedService<BackgroundTaskQueueService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddSingleton<IClock>(_ => NodaTime.SystemClock.Instance);
builder.Services.AddSingleton<IDateTimeZoneProvider>(_ => DateTimeZoneProviders.Tzdb);
builder.Services.AddSingleton<ICalendarPresenceTracker, CalendarPresenceTracker>();
builder.Services.AddScoped<ITaskReminderScheduler, TaskReminderScheduler>();
builder.Services.AddScoped<IPushNotificationService, PushNotificationService>();
builder.Services.AddScoped<ITaskReminderDispatcher, TaskReminderDispatcher>();
builder.Services.Configure<BrevoOptions>(builder.Configuration.GetSection(BrevoOptions.SectionName));
builder.Services.Configure<PushOptions>(builder.Configuration.GetSection(PushOptions.SectionName));
builder.Services.PostConfigure<PushOptions>(options =>
{
    var publicKey = builder.Configuration["Vapid:Public"];
    if (!string.IsNullOrWhiteSpace(publicKey))
    {
        options.PublicKey = publicKey;
    }

    var privateKey = builder.Configuration["Vapid:Private"];
    if (!string.IsNullOrWhiteSpace(privateKey))
    {
        options.PrivateKey = privateKey;
    }
});
builder.Services.AddSingleton(provider =>
{
    var options = provider.GetRequiredService<IOptions<BrevoOptions>>().Value;
    var configuration = new Configuration
    {
        BasePath = "https://api.brevo.com/v3"
    };

    if (!string.IsNullOrWhiteSpace(options.ApiKey))
    {
        configuration.ApiKey["api-key"] = options.ApiKey;
    }

    return new TransactionalEmailsApi(configuration);
});
builder.Services.AddSingleton<ICalendarShareEmailService, CalendarShareEmailService>();
builder.Services.AddSingleton(provider =>
{
    var pushOptions = provider.GetRequiredService<IOptions<PushOptions>>().Value;
    var client = new PushServiceClient();
    if (!string.IsNullOrWhiteSpace(pushOptions.PublicKey) && !string.IsNullOrWhiteSpace(pushOptions.PrivateKey))
    {
        client.DefaultAuthentication = new VapidAuthentication(pushOptions.PublicKey, pushOptions.PrivateKey)
        {
            Subject = pushOptions.Subject,
        };
    }

    return client;
});

builder.Services
    .AddSignalR()
    .AddJsonProtocol(o => { o.PayloadSerializerOptions.PropertyNamingPolicy = null; });


var frontendOrigins = new string[] { "https://planning.keithrm.com", "https://localhost:3000" };
builder.Services.AddCors(o =>
    o.AddDefaultPolicy(p =>
        p.WithOrigins(frontendOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials()));

builder.Services.AddAuthentication(opts =>
    {
        opts.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
        opts.DefaultChallengeScheme = "Google";
        opts.DefaultSignInScheme = CookieAuthenticationDefaults.AuthenticationScheme;
    })
    .AddCookie(CookieAuthenticationDefaults.AuthenticationScheme, o =>
    {
        o.Cookie.Name = "pp_auth";
        o.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        o.Cookie.SameSite = SameSiteMode.None;
        o.SlidingExpiration = true;
        o.ExpireTimeSpan = TimeSpan.FromDays(14);
    })
    .AddGoogle("Google", o =>
    {
        o.ClientId = builder.Configuration["Google:ClientId"]!;
        o.ClientSecret = builder.Configuration["Google:ClientSecret"]!;
        o.ClaimActions.MapJsonKey("urn:google:picture", "picture");
        o.SignInScheme = CookieAuthenticationDefaults.AuthenticationScheme;
        o.SaveTokens = true;

        o.Events.OnTicketReceived += context =>
        {
            var queue = context.HttpContext.RequestServices.GetRequiredService<IBackgroundTaskQueue>();
            var principal = context.Principal;

            if (principal is null)
                return Task.CompletedTask;

            queue.Queue(async _ =>
            {
                using var scope = context.HttpContext.RequestServices.CreateScope();
                var users = scope.ServiceProvider.GetRequiredService<IUserService>();
                await users.AddUserFromClaimsAsync(principal);
            });

            return Task.CompletedTask;
        };
    });

builder.Services
    .AddControllers()
    .AddJsonOptions(o => { o.JsonSerializerOptions.PropertyNamingPolicy = null; });

var app = builder.Build();
app.MapGet("/api/health", () => "Online");

app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedFor
});

if (!app.Environment.IsDevelopment())
    app.UseHsts();

app.UseCors();
app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.UseHangfireDashboard("/jobs");
}

app.MapControllers();
app.MapHub<CalendarHub>("/hubs/calendar");

await MigrateDb();
app.Run();

async Task MigrateDb()
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    await db.Database.MigrateAsync();
}
