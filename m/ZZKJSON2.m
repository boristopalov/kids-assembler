ZZKJSON2 ;KIDS ASSEMBLER - FileMan file definitions ;12/22/2026
 ;;1.0;KIDS ASSEMBLER;;Dec 22, 2026
 Q
FILES ;every file in the transport global, and any listed in the build without content
 N F,L,NAME,OWN,S,T
 S F=0 F  S F=$O(@GR@("FIA",F)) Q:'F  S L(F)=1,OWN(F)=F
 S F=0 F  S F=$O(L(F)) Q:'F  S S=0 F  S S=$O(@GR@("FIA",F,S)) Q:'S  S:'$D(OWN(S)) OWN(S)=F
 S F=0 F  S F=$O(@GR@("UP",F)) Q:'F  S S=0 F  S S=$O(@GR@("UP",F,S)) Q:'S  S:'$D(OWN(S))&$D(OWN(F)) OWN(S)=OWN(F)
 S F=0 F  S F=$O(@GR@("BLD",BN,4,F)) Q:'F  S:'$D(L(F)) L(F)=0
 S F=0 F  S F=$O(@GR@("BLD",BN,4,"APDD",F)) Q:'F  S:'$D(L(F)) L(F)=0
 S F=0 F  S F=$O(L(F)) Q:'F!ERR  D
 . S NAME=$G(@GR@("FIA",F)),NAME=F_$S(NAME]"":" "_NAME,1:"")
 . S T=$$COMP^ZZKJSON3("FILE",NAME),@T@("number")=F S:'L(F) @T@("listedOnly")="true"
 . Q:'$$OPEN^ZZKJSON1($$FNAME^ZZKJSON1("FILE",NAME))
 . D ONE,CLOSE^ZZKJSON1
 Q
ONE ;one file; variables come from FILES
 N I,K,R,SUBS,X
 S R=$NA(@GR@("^DD",F)),SUBS=0
 D OB^ZZKJSON1(""),V^ZZKJSON1("type","FILE"),V^ZZKJSON1("name",NAME)
 D OA^ZZKJSON1("fields"),FLDS(F),CA^ZZKJSON1
 S K=0 F  S K=$O(@R@(K)) Q:'K  I K'=F,$O(@R@(K,0)) D
 . I 'SUBS S SUBS=1 D OB^ZZKJSON1("subfiles")
 . D OA^ZZKJSON1(K),FLDS(K),CA^ZZKJSON1
 D:SUBS CB^ZZKJSON1
 ; everything that is not a field stays raw, in the order KIDS sends it
 I $D(@GR@("BLD",BN,4,F)) D RAW^ZZKJSON1($NA(@GR@("BLD",BN,4)),F,"""BLD"",4,"_F)
 I $D(@GR@("BLD",BN,4,"APDD",F)) D RAW^ZZKJSON1($NA(@GR@("BLD",BN,4,"APDD")),F,"""BLD"",4,""APDD"","_F)
 F I=1:1 S X=$P("DATA;FIA;FRV1;FRV1K;FRVL;IX;KEY;KEYPTR;PGL;SEC;UP;^DD;^DIC",";",I) Q:X=""  D SEC(X) D:X="^DD" REST
 D INTERN^ZZKJSON1,CB^ZZKJSON1
 Q
FLDS(K) ;the fields of one file or subfile
 N D S D=0 F  S D=$O(@R@(K,D)) Q:'D  D FLD(K,D)
 Q
REST ;the nodes of the dictionary that do not belong to a field
 N D,K
 I $D(@R)#2 D ADD^ZZKJSON1("N","(""^DD"","_F_")",@R)
 S K="" F  S K=$O(@R@(K)) Q:K=""  D
 . I $D(@R@(K))#2 D ADD^ZZKJSON1("N","("_$$KEY(K)_")",@R@(K))
 . S D="" F  S D=$O(@R@(K,D)) Q:D=""  I '(D>0&(D=+D)) D RAW^ZZKJSON1($NA(@R@(K)),D,$$KEY(K)_","_$$SB^ZZKJSON1(D))
 Q
KEY(K) Q """^DD"","_F_","_$$SB^ZZKJSON1(K)
SEC(X) ;a section of the transport global, as far as it belongs to this file
 N K,S
 I X="SEC" S S="" F  S S=$O(@GR@(X,S)) Q:S=""  S K=0 F  S K=$O(@GR@(X,S,K)) Q:'K  I $G(OWN(K))=F D
 . D RAW^ZZKJSON1($NA(@GR@(X,S)),K,"""SEC"","_$$SB^ZZKJSON1(S)_","_K)
 Q:X="SEC"
 S K=0 F  S K=$O(@GR@(X,K)) Q:'K  I $G(OWN(K))=F,'(X="^DD"&(K=F)) D RAW^ZZKJSON1($NA(@GR@(X)),K,""""_X_""","_K)
 Q
KEY(K) Q """^DD"","_F_","_$$SB^ZZKJSON1(K)
FLD(S,D) ;one field of file or subfile S
 N FR,K,KY,NM,ONE
 S FR=$NA(@R@(S,D))
 D OB^ZZKJSON1(""),V^ZZKJSON1("number",D)
 I $D(@FR)#2 D ADD^ZZKJSON1("N","("_$$KEY(S)_","_D_")",@FR)
 S K="" F  S K=$O(@FR@(K)) Q:K=""  D
 . S KY=$$KEY(S)_","_D_","_$$SB^ZZKJSON1(K),ONE=$D(@FR@(K))=1
 . I ONE,K=0,$L(@FR@(0),U)>4 D ZERO(@FR@(0)) Q
 . I ONE S NM=$P($P(";3:help;4:executableHelp;12:screenNote;12.1:screen;2:outputTransform;9:writeAccess;9.1:computeText;",";"_K_":",2),";") I NM]"" D V^ZZKJSON1(NM,@FR@(K)) Q
 . I K=21!(K=23),$$LINES^ZZKJSON1(FR,K,KY,$S(K=21:"description",1:"technicalDescription")) Q
 . I K=1,$D(@FR@(1))=10 D XREF Q
 . D RAW^ZZKJSON1(FR,K,KY)
 D CB^ZZKJSON1
 Q
ZERO(Z) ;name^type^detail^location^code
 N B,C,I,T,X
 S T=$P(Z,U,2),X=$P(Z,U,3) D V^ZZKJSON1("name",$P(Z,U))
 S B=$S($E(T)="R":$E(T,2,99),1:T)
 S C=$S(B="S":"set of codes",B="D":"date",B="F":"free text",B="N":"number",B="K":"M code",B="V":"variable pointer",B="W":"word processing",1:"")
 I C]"" D V^ZZKJSON1("type",C) D:B'=T N^ZZKJSON1("required","true")
 E  D
 . S C=$S($E(B)?1N:"multiple",B["C":"computed",B["S":"set of codes",B["D":"date",B["V":"variable pointer",B["P":"pointer",B["K":"M code",B["W":"word processing",B["N":"number",B["F":"free text",1:"field")
 . D V^ZZKJSON1("type",C_" ("_T_")")
 I T["S",$$SET(X) D OA^ZZKJSON1("choices") D  D CA^ZZKJSON1
 . F I=1:1:$L(X,";")-1 D V^ZZKJSON1("",$P(X,";",I))
 E  I X]"" D V^ZZKJSON1($S(T["P":"pointsTo",1:"detail"),X)
 I $P(Z,U,4)]"" D V^ZZKJSON1("location",$P(Z,U,4))
 I $P(Z,U,5,999)]"" D V^ZZKJSON1($S(T["C":"compute",1:"inputTransform"),$P(Z,U,5,999))
 Q
SET(X) ;1 if X is code:meaning;code:meaning;
 N I,OK S OK=X]""&($E(X,$L(X))=";")
 F I=1:1:$L(X,";")-1 S:$P($P(X,";",I),":")=""!($P(X,";",I)'[":") OK=0
 Q OK
XREF ;cross-references; variables come from FLD
 N CT,ID,J,L
 S L=$NA(@FR@(1)),CT=0 D OA^ZZKJSON1("crossReferences")
 S ID="" F  S ID=$O(@L@(ID)) Q:ID=""  D
 . I ID=0,$D(@L@(0))=1 Q
 . I '(ID=+ID)!($D(@L@(ID))#2) D RAW^ZZKJSON1(L,ID,KY_","_$$SB^ZZKJSON1(ID)) Q
 . S CT=CT+1 D OB^ZZKJSON1(""),N^ZZKJSON1("#",$S(ID<1:"0",1:"")_ID)
 . S J="" F  S J=$O(@L@(ID,J)) Q:J=""  D
 . . I $D(@L@(ID,J))=1,J?1N,J<3 D V^ZZKJSON1($P("index^set^kill",U,J+1),@L@(ID,J)) Q
 . . D RAW^ZZKJSON1($NA(@L@(ID)),J,KY_","_ID_","_$$SB^ZZKJSON1(J))
 . D CB^ZZKJSON1
 D CA^ZZKJSON1,HDR^ZZKJSON1(KY,CT,L)
 Q
