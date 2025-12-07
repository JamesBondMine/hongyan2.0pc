import { useToggle } from "ahooks"
import { omit } from "lodash"
import React, { useMemo, useState } from "react"

import NormalFileIcon from "~/App/Popup/SendFileConfirmationModal/NormalFileIcon"
import { FileUploadType } from "~/App/View/GroupSendingAssistant/FileUpload"
import uploadingImage from "~/components/assets/image-uploading.svg"
import { DecryptImage } from "~/components/DecryptImage"
import { MediaDetailModal } from "~/components/MediaDetialModal/MediaMetialModal"
import { FILE_TYPE, MEDIA_TYPE, UPLOAD_SQUARE_WIDTH } from "~/constant"
import { useStopPropagation } from "~/hooks"
import { Grid, Image } from "~/system"
import { makeFileUrl } from "~/utils"

import { ReactComponent as PlayImage } from "./assets/image-play.svg"

type FileReviewProps = {
  fileObject: FileUploadType
}

export const FileReview: React.FC<FileReviewProps> = ({ fileObject }) => {
  const type = fileObject?.type as MEDIA_TYPE

  const isImage = useMemo(() => type === MEDIA_TYPE.IMAGE, [type])

  const isVideo = useMemo(() => type === MEDIA_TYPE.VIDEO, [type])

  const isMediaType = useMemo(() => isImage || isVideo, [isImage, isVideo])

  const [imageLoading, setImageLoading] = useState(true)
  const [visibleOfMediaDetailModal, { set: setVisible, setRight: openModal }] = useToggle(false)
  const fileType = fileObject?.name?.split(".").pop() || FILE_TYPE.OTHER

  const handleClickDetail = useStopPropagation(openModal)
  const MediaDetailModalProps = {
    ...omit(fileObject, ["progress", "status"]),
    type,
    setVisible,
  }

  return (
    <Grid
      width={UPLOAD_SQUARE_WIDTH}
      height={UPLOAD_SQUARE_WIDTH}
      borderColor={"groupSending.border"}
      borderRadius={4}
      overflow={"hidden"}
    >
      {isMediaType ? (
        <Grid
          position="relative"
          container
          sx={{ cursor: "pointer" }}
          alignItems="center"
          justifyContent="center"
          onClick={handleClickDetail}
          width={UPLOAD_SQUARE_WIDTH}
          height={UPLOAD_SQUARE_WIDTH}
        >
          <DecryptImage
            detailPath={fileObject.thumbnailPath || fileObject.url}
            sx={{ maxWidth: "100%", borderRadius: "4px", objectFit: "cover" }}
            onLoad={() => {
              setImageLoading(false)
            }}
          />
          {/*<Image*/}
          {/*  src={fileUrl(fileObject.thumbnailPath || fileObject.url)}*/}
          {/*  sx={{ maxWidth: "100%", borderRadius: "4px", objectFit: "cover" }}*/}
          {/*  */}
          {/*/>*/}

          {isVideo && !imageLoading && (
            <Grid container={true} alignItems="center" justifyContent="center" position="absolute">
              <PlayImage />
            </Grid>
          )}
          {
            <Grid
              container
              alignItems="center"
              justifyContent="center"
              height={32}
              width={32}
              style={{ position: "absolute", opacity: imageLoading ? 1 : 0, zIndex: imageLoading ? 1 : 0 }}
            >
              <Image src={uploadingImage} width={32} height={32} />
            </Grid>
          }
        </Grid>
      ) : (
        <Grid
          container
          borderRadius={4}
          justifyContent={"center"}
          alignItems={"center"}
          width={UPLOAD_SQUARE_WIDTH}
          height={UPLOAD_SQUARE_WIDTH}
          border={1}
          borderColor={"groupSending.border"}
        >
          <NormalFileIcon fileType={fileType} />
        </Grid>
      )}
      {visibleOfMediaDetailModal && <MediaDetailModal {...MediaDetailModalProps} />}
    </Grid>
  )
}
