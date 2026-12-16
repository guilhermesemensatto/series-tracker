import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { UploadCloud } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import Cropper, { type ReactCropperElement } from 'react-cropper';
import 'cropperjs/dist/cropper.css';

type Props = {
  uploadPhoto: (file: Blob) => void;
  loading: boolean;
};

export default function PhotoUploadWidget({ uploadPhoto, loading }: Props) {
  const [files, setFiles] = useState<(File & { preview: string })[]>([]);
  const cropperRef = useRef<ReactCropperElement>(null);

  useEffect(() => {
    return () => {
      files.forEach((file) => URL.revokeObjectURL(file.preview));
    };
  }, [files]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setFiles(
      acceptedFiles.map((file) =>
        Object.assign(file, {
          preview: URL.createObjectURL(file),
        }),
      ),
    );
  }, []);

  const onCrop = useCallback(() => {
    const cropper = cropperRef.current?.cropper;
    cropper?.getCroppedCanvas().toBlob((blob) => {
      if (blob) uploadPhoto(blob);
    });
  }, [uploadPhoto]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
        gap: 3,
      }}
    >
      <Box>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--brand-secondary)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 1 }}>
          1. Select photo
        </Typography>
        <Box
          {...getRootProps()}
          sx={{
            border: `2px dashed ${isDragActive ? 'var(--brand-secondary)' : 'var(--border-structural)'}`,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--surface-subblock)',
            p: 3,
            textAlign: 'center',
            height: 260,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.5,
            cursor: 'pointer',
          }}
        >
          <input {...getInputProps()} />
          <UploadCloud size={44} style={{ color: 'var(--brand-secondary)' }} />
          <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            Drop image here or click to browse
          </Typography>
        </Box>
      </Box>

      <Box>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--brand-secondary)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 1 }}>
          2. Crop
        </Typography>
        {files[0]?.preview && (
          <Cropper
            src={files[0].preview}
            style={{ height: 260, width: '100%' }}
            initialAspectRatio={1}
            aspectRatio={1}
            preview=".img-preview"
            guides={false}
            viewMode={1}
            background={false}
            ref={cropperRef}
          />
        )}
      </Box>

      <Box>
        {files[0]?.preview && (
          <>
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--brand-secondary)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 1 }}>
              3. Preview & Upload
            </Typography>
            <div
              className="img-preview"
              style={{
                height: 210,
                width: 210,
                overflow: 'hidden',
                borderRadius: 12,
                border: '1px solid var(--border-structural)',
              }}
            />
            <Button
              sx={{
                mt: 1.5,
                width: 210,
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
                '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
              }}
              onClick={onCrop}
              variant="contained"
              disabled={loading}
            >
              Upload
            </Button>
          </>
        )}
      </Box>
    </Box>
  );
}
