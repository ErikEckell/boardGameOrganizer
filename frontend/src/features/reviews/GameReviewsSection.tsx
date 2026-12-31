import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { ApiError, getErrorMessage } from '../../api/httpClient';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Form } from '../../components/Form';
import { FormTextField } from '../../components/FormTextField';
import { LoadMoreButton } from '../../components/LoadMoreButton';
import { PageSection } from '../../components/PageSection';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import { MAXIMUM_REVIEW_RATING, RatingInput } from '../../components/RatingInput';
import { ResponsiveDialog } from '../../components/ResponsiveDialog';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { useFormFields } from '../../hooks/useFormFields';
import { formatAverage, formatReviewCount } from './formatReview';
import type { OwnReview } from './reviewTypes';
import { useDeleteReview, useGameReviews, useSaveReview } from './useReviews';

const MAXIMUM_COMMENT_LENGTH = 2000;
const COMMENT_ROWS = 4;
const MISSING_RATING_MESSAGE = 'Elige una nota.';

function ReviewCard({ title, review }: { title: string; review: OwnReview }) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Typography component="h3" variant="subtitle1" sx={{ overflowWrap: 'anywhere' }}>
          {title}: {review.rating} de {MAXIMUM_REVIEW_RATING}
        </Typography>
        {review.comment === null ? null : (
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
            {review.comment}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

interface ReviewDialogProps {
  gameId: number;
  savedReview: OwnReview | null;
  onClose: () => void;
}

function ReviewDialog({ gameId, savedReview, onClose }: ReviewDialogProps) {
  const saveReview = useSaveReview(gameId);
  const [rating, setRating] = useState(savedReview?.rating ?? null);
  const [isRatingMissing, setIsRatingMissing] = useState(false);
  const { values, getFieldProps } = useFormFields(
    { comment: savedReview?.comment ?? '' },
    saveReview.error,
  );
  const ratingError =
    saveReview.error instanceof ApiError ? saveReview.error.fieldErrors.rating : undefined;

  return (
    <ResponsiveDialog title="Tu reseña" isOpen onClose={onClose}>
      <Form
        submitLabel="Guardar"
        isSubmitting={saveReview.isPending}
        error={saveReview.error}
        onSubmit={() => {
          if (rating === null) {
            setIsRatingMissing(true);
            return;
          }
          saveReview.mutate({ rating, comment: values.comment }, { onSuccess: onClose });
        }}
      >
        <RatingInput
          label="Tu nota"
          value={rating}
          errorMessage={isRatingMissing ? MISSING_RATING_MESSAGE : ratingError}
          onChange={(selectedRating) => {
            setRating(selectedRating);
            setIsRatingMissing(false);
          }}
        />
        <FormTextField
          {...getFieldProps('comment')}
          label="Comentario"
          helperText="Opcional. Lo verá quien use la app."
          multiline
          minRows={COMMENT_ROWS}
          slotProps={{ htmlInput: { maxLength: MAXIMUM_COMMENT_LENGTH } }}
        />
      </Form>
    </ResponsiveDialog>
  );
}

export function GameReviewsSection({ gameId }: { gameId: number }) {
  const reviewsQuery = useGameReviews(gameId);
  const deleteReview = useDeleteReview(gameId);
  const [openDialog, setOpenDialog] = useState<'edit' | 'delete' | null>(null);

  function closeDialog() {
    setOpenDialog(null);
    deleteReview.reset();
  }

  return (
    <PageSection title="Reseñas">
      <QueryStateBoundary
        query={reviewsQuery}
        loadingLabel="Cargando las reseñas"
        errorMessage={getErrorMessage(reviewsQuery.error)}
      >
        {({ average_rating, review_count, own_review, can_review, reviews }) => (
          <>
            <Typography color="textSecondary">
              {average_rating === null
                ? 'Aún no hay reseñas de este juego.'
                : `${formatAverage(average_rating)} de ${String(MAXIMUM_REVIEW_RATING)} · ${formatReviewCount(review_count)}`}
            </Typography>
            {own_review ? <ReviewCard title="Tu nota" review={own_review} /> : null}
            {can_review ? (
              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  color="secondary"
                  onClick={() => {
                    setOpenDialog('edit');
                  }}
                >
                  {own_review ? 'Cambiar tu reseña' : 'Escribir una reseña'}
                </Button>
                {own_review ? (
                  <Button
                    color="error"
                    onClick={() => {
                      setOpenDialog('delete');
                    }}
                  >
                    Borrar
                  </Button>
                ) : null}
              </Stack>
            ) : (
              <Typography variant="body2" color="textSecondary">
                Para reseñarlo, márcalo primero en «Lo tengo».
              </Typography>
            )}
            {reviews.length > 0 ? (
              <ResponsiveGrid>
                {reviews.map((review) => (
                  <ReviewCard key={review.username} title={review.username} review={review} />
                ))}
              </ResponsiveGrid>
            ) : null}
            <LoadMoreButton label="Ver más reseñas" query={reviewsQuery} />
            {openDialog === 'edit' ? (
              <ReviewDialog gameId={gameId} savedReview={own_review} onClose={closeDialog} />
            ) : null}
            {openDialog === 'delete' ? (
              <ConfirmDialog
                title="¿Borrar tu reseña?"
                description="Tu nota dejará de contar en los rankings."
                confirmLabel="Borrar"
                isConfirming={deleteReview.isPending}
                error={deleteReview.error}
                onConfirm={() => {
                  deleteReview.mutate(undefined, { onSuccess: closeDialog });
                }}
                onClose={closeDialog}
              />
            ) : null}
          </>
        )}
      </QueryStateBoundary>
    </PageSection>
  );
}
