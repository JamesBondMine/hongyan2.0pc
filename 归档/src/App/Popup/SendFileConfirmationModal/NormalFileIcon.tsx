import React from "react"

import { FILE_TYPE } from "~/constant"

import { ReactComponent as DocFileIcon } from "./assets/icon-file-doc.svg"
import { ReactComponent as OtherFileIcon } from "./assets/icon-file-other.svg"
import { ReactComponent as PdfFileIcon } from "./assets/icon-file-pdf.svg"
import { ReactComponent as TxtFileIcon } from "./assets/icon-file-txt.svg"
import { ReactComponent as XlsFileIcon } from "./assets/icon-file-xls.svg"
import { ReactComponent as ZipFileIcon } from "./assets/icon-file-zip.svg"

type NormalFileIconType = {
  fileType?: string
}
const NormalFileIcon: React.FC<NormalFileIconType> = ({ fileType = FILE_TYPE.OTHER }) => {
  const { PDF, DOC, TXT, XLS, XLSX, DOCX, ZIP } = FILE_TYPE
  switch (fileType) {
    case PDF:
      return <PdfFileIcon />
    case DOC:
    case DOCX:
      return <DocFileIcon />
    case TXT:
      return <TxtFileIcon />
    case XLS:
    case XLSX:
      return <XlsFileIcon />
    case ZIP:
      return <ZipFileIcon />
    default:
      return <OtherFileIcon />
  }
}

export default NormalFileIcon
