from rest_framework import serializers
from .models import User, Document, QuizResult

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'name', 'email', 'accountType', 'role', 'companyId']

class DocumentSerializer(serializers.ModelSerializer):
    uploadedBy = UserSerializer(read_only=True)
    userId = UserSerializer(read_only=True)
    
    class Meta:
        model = Document
        fields = '__all__'

class QuizResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizResult
        fields = '__all__'
