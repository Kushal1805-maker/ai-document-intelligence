from django.urls import path
from . import views

urlpatterns = [
    # Auth
    path('auth/register', views.register_user, name='register'),
    path('auth/login', views.login_user, name='login'),
    path('auth/forgot-password', views.forgot_password, name='forgot_password'),
    path('auth/me', views.get_me, name='get_me'),

    # Documents  (no trailing slash — matches frontend calls)
    path('documents', views.list_documents, name='list_documents'),
    path('documents/upload', views.upload_document, name='upload_document'),
    path('documents/<int:id>', views.delete_document, name='delete_document'),

    # Queries
    path('queries', views.query_documents, name='query_documents'),

    # Tutor
    path('tutor/query', views.tutor_query, name='tutor_query'),
    path('tutor/quiz', views.generate_quiz, name='generate_quiz'),
    path('tutor/explain-problem', views.explain_code, name='explain_code'),  # matches frontend

    # Progress
    path('progress/submit', views.submit_quiz, name='submit_quiz'),           # matches frontend
    path('progress/weak-topics', views.get_weak_topics, name='get_weak_topics'),  # NEW
    path('progress/roadmap', views.get_roadmap, name='get_roadmap'),
]
