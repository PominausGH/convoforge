"""friend challenge progress on cf_users

Revision ID: e3f7a9c1b254
Revises: c42e8f1a9d37
Create Date: 2026-12-06
"""
from alembic import op
import sqlalchemy as sa

revision = 'e3f7a9c1b254'
down_revision = 'c42e8f1a9d37'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('cf_users', sa.Column('friend_challenges', sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column('cf_users', 'friend_challenges')
