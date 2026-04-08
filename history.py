"""
Translation History Module
CRUD operations for user translation history
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
import logging

from database import get_db
from models import User, TranslationHistory
from schemas import HistoryResponse, HistoryItem, DeleteResponse
from auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/history", response_model=HistoryResponse)
async def get_history(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    translation_type: str = Query(None, description="Filter by type: text, file, image, multi"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get paginated translation history for the current user.
    Supports filtering by translation type.
    """
    query = db.query(TranslationHistory).filter(
        TranslationHistory.user_id == current_user.id
    )

    # Apply type filter
    if translation_type:
        query = query.filter(TranslationHistory.translation_type == translation_type)

    # Get total count
    total = query.count()

    # Apply pagination and ordering
    items = (
        query
        .order_by(desc(TranslationHistory.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return HistoryResponse(
        items=[HistoryItem.from_orm(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/history/{history_id}", response_model=HistoryItem)
async def get_history_item(
    history_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific history item by ID"""
    item = db.query(TranslationHistory).filter(
        TranslationHistory.id == history_id,
        TranslationHistory.user_id == current_user.id,
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"History item {history_id} not found"
        )

    return HistoryItem.from_orm(item)


@router.delete("/history/{history_id}", response_model=DeleteResponse)
async def delete_history_item(
    history_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a specific history item"""
    item = db.query(TranslationHistory).filter(
        TranslationHistory.id == history_id,
        TranslationHistory.user_id == current_user.id,
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"History item {history_id} not found"
        )

    db.delete(item)
    db.commit()

    logger.info(f"Deleted history item {history_id} for user {current_user.id}")

    return DeleteResponse(message="History item deleted successfully", id=history_id)


@router.delete("/history", response_model=dict)
async def clear_all_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Clear all translation history for the current user"""
    deleted_count = db.query(TranslationHistory).filter(
        TranslationHistory.user_id == current_user.id
    ).delete()

    db.commit()

    logger.info(f"Cleared {deleted_count} history items for user {current_user.id}")

    return {"message": f"Cleared {deleted_count} history items", "deleted_count": deleted_count}
