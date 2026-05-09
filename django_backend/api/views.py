import os
from django_q.tasks import async_task
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth.hashers import make_password, check_password
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User, Document, QuizResult
from .serializers import UserSerializer, DocumentSerializer, QuizResultSerializer
from .services import rag_service, tutor_service, progress_service

PUBLIC_EMAIL_DOMAINS = [
    'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'live.com',
    'icloud.com', 'protonmail.com', 'aol.com', 'mail.com', 'zoho.com',
    'yandex.com', 'gmx.com'
]

def detect_account_type(email):
    domain = email.split('@')[1].lower() if '@' in email else ''
    if domain in PUBLIC_EMAIL_DOMAINS:
        return 'personal', None
    return 'company', domain

def detect_user_role(email, account_type):
    if account_type == 'personal':
        return 'user'
    prefix = email.split('@')[0].lower() if '@' in email else ''
    admin_keywords = ['admin', 'administrator', 'manager', 'hr', 'owner', 'ceo', 'cto']
    if any(k in prefix for k in admin_keywords):
        return 'admin'
    return 'worker'

@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    data = request.data
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not name or not email or not password:
        return Response({'message': 'All fields are required'}, status=status.HTTP_400_BAD_REQUEST)
    
    if len(password) < 6:
        return Response({'message': 'Password must be at least 6 characters long'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(email=email.lower()).exists():
        return Response({'message': 'User already exists with this email'}, status=status.HTTP_400_BAD_REQUEST)

    account_type, company_id = detect_account_type(email)
    role = detect_user_role(email, account_type)

    user = User.objects.create(
        username=email.lower(),
        email=email.lower(),
        name=name,
        password=make_password(password),
        accountType=account_type,
        role=role,
        companyId=company_id
    )

    refresh = RefreshToken.for_user(user)
    refresh['email'] = user.email
    refresh['role'] = user.role
    refresh['accountType'] = user.accountType
    refresh['companyId'] = user.companyId

    serializer = UserSerializer(user)
    return Response({
        'message': 'User created successfully',
        'user': serializer.data,
        'token': str(refresh.access_token)
    }, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([AllowAny])
def login_user(request):
    data = request.data
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return Response({'message': 'Email and password are required'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email.lower())
    except User.DoesNotExist:
        return Response({'message': 'Invalid email or password'}, status=status.HTTP_400_BAD_REQUEST)

    if not check_password(password, user.password):
        return Response({'message': 'Invalid email or password'}, status=status.HTTP_400_BAD_REQUEST)

    refresh = RefreshToken.for_user(user)
    refresh['email'] = user.email
    refresh['role'] = user.role
    refresh['accountType'] = user.accountType
    refresh['companyId'] = user.companyId

    serializer = UserSerializer(user)
    return Response({
        'message': 'Login successful',
        'user': serializer.data,
        'token': str(refresh.access_token)
    })

@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password(request):
    return Response({'message': 'If an account with that email exists, we have sent password reset instructions'})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_me(request):
    serializer = UserSerializer(request.user)
    return Response(serializer.data)

# Document Views
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_documents(request):
    user = request.user
    if user.accountType == 'company':
        docs = Document.objects.filter(companyId=user.companyId).order_by('-uploadedAt')
    else:
        docs = Document.objects.filter(userId=user).order_by('-uploadedAt')
    serializer = DocumentSerializer(docs, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_document(request):
    user = request.user
    # Accept both 'file' and 'document' field names (frontend sends 'document')
    file = request.FILES.get('document') or request.FILES.get('file')
    if not file:
        return Response({'error': 'No file uploaded'}, status=status.HTTP_400_BAD_REQUEST)
        
    allowed_types = ['application/pdf', 'text/plain', 'text/markdown']
    if file.content_type not in allowed_types:
        return Response({'error': 'Invalid file type. Only PDF and text files are allowed.'}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        # Extract text using PyPDF2 or pdfplumber
        import pdfplumber
        extracted_text = ""
        with pdfplumber.open(file) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    extracted_text += text + "\n"
                    
        doc = Document.objects.create(
            filename=file.name,
            originalName=file.name,
            fileType=file.content_type,
            fileSize=file.size,
            extractedText=extracted_text,
            uploadedBy=user,
            userId=user,
            companyId=user.companyId,
            file=file,
            processingStatus='processing',
        )

        # Offload heavy processing to a background worker (non-blocking)
        async_task(
            'api.services.document_processor.process_document',
            doc.id,
            extracted_text,
            task_name=f'process_doc_{doc.id}',
        )

        serializer = DocumentSerializer(doc)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_document(request, id):
    try:
        doc = Document.objects.get(id=id)
        if doc.userId != request.user and request.user.role != 'admin':
            return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
        # Remove vectors from ChromaDB before deleting the DB record
        from .services.document_processor import delete_document_from_chroma
        delete_document_from_chroma(doc.id)
        doc.delete()
        return Response({'message': 'Document deleted successfully'})
    except Document.DoesNotExist:
        return Response({'error': 'Document not found'}, status=status.HTTP_404_NOT_FOUND)

# Query / RAG Views
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def query_documents(request):
    data = request.data
    query = data.get('query')
    document_ids = data.get('documentIds')
    
    if not query:
        return Response({'error': 'Query is required'}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        result = rag_service.query_documents(query, document_ids, request.user.id)
        return Response(result)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Tutor Views
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def tutor_query(request):
    data = request.data
    query = data.get('query')
    document_ids = data.get('documentIds')
    mode = data.get('mode', 'explain')
    custom_prompt = data.get('customPrompt')
    
    if not query:
        return Response({'error': 'Query is required'}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        result = tutor_service.process_tutor_query(query, document_ids, mode, custom_prompt, request.user.id)
        return Response(result)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_quiz(request):
    data = request.data
    topic = data.get('topic')
    document_ids = data.get('documentIds')
    count = data.get('count', 5)
    difficulty = data.get('difficulty', 'medium')
    document_context = data.get('documentContext', '')
    
    try:
        result = tutor_service.generate_structured_quiz(document_ids, topic, count, difficulty, document_context)
        return Response(result)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def explain_code(request):
    problem_text = request.data.get('problemText')
    if not problem_text:
        return Response({'error': 'Problem text is required'}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        result = tutor_service.explain_coding_problem(problem_text)
        return Response(result)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Progress Views
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_quiz(request):
    data = request.data
    topic = data.get('topic')
    questions = data.get('questions', [])
    document_ids = data.get('documentIds', [])
    
    if not topic or not questions:
        return Response({'error': 'Topic and questions are required'}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        result = progress_service.submit_quiz_result(request.user.id, topic, questions, document_ids)
        return Response(result)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_weak_topics(request):
    try:
        result = progress_service.get_weak_topics(request.user.id)
        return Response(result)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_roadmap(request):
    try:
        result = progress_service.generate_roadmap(request.user.id)
        return Response(result)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
