from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    ACCOUNT_TYPE_CHOICES = [
        ('personal', 'Personal'),
        ('company', 'Company'),
    ]
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('worker', 'Worker'),
        ('user', 'User'),
    ]
    
    # name will be stored in first_name/last_name or a custom name field
    name = models.CharField(max_length=255)
    email = models.EmailField(unique=True)
    accountType = models.CharField(max_length=20, choices=ACCOUNT_TYPE_CHOICES, default='personal')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='user')
    companyId = models.CharField(max_length=255, null=True, blank=True)
    resetPasswordToken = models.CharField(max_length=255, null=True, blank=True)
    resetPasswordExpires = models.DateTimeField(null=True, blank=True)
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'name']

class Document(models.Model):
    CATEGORY_CHOICES = [
        ('policy', 'Policy'),
        ('handbook', 'Handbook'),
        ('procedure', 'Procedure'),
        ('guideline', 'Guideline'),
        ('other', 'Other'),
    ]
    
    PROCESSING_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]

    filename = models.CharField(max_length=255)
    originalName = models.CharField(max_length=255)
    fileType = models.CharField(max_length=50)
    fileSize = models.IntegerField()
    extractedText = models.TextField()
    summary = models.TextField(null=True, blank=True)
    processingStatus = models.CharField(
        max_length=20, choices=PROCESSING_STATUS_CHOICES, default='pending'
    )

    uploadedBy = models.ForeignKey(User, on_delete=models.CASCADE, related_name='uploaded_documents')
    userId = models.ForeignKey(User, on_delete=models.CASCADE, related_name='user_documents')
    companyId = models.CharField(max_length=255, null=True, blank=True)

    isPublic = models.BooleanField(default=True)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='policy')
    uploadedAt = models.DateTimeField(auto_now_add=True)

    file = models.FileField(upload_to='documents/', null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=['userId']),
            models.Index(fields=['companyId']),
            models.Index(fields=['-uploadedAt']),
        ]

class QuizResult(models.Model):
    userId = models.ForeignKey(User, on_delete=models.CASCADE, related_name='quiz_results')
    topic = models.CharField(max_length=255)
    documentIds = models.JSONField(default=list, blank=True)
    questions = models.JSONField(default=list, blank=True)
    score = models.FloatField()
    totalQuestions = models.IntegerField()
    correctCount = models.IntegerField()
    
    createdAt = models.DateTimeField(auto_now_add=True)
    updatedAt = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['userId', 'topic', '-createdAt']),
        ]
