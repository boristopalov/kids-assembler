ZZKJSON ;KIDS ASSEMBLER - Export KIDS components as JSON ;12/22/2026
 ;;1.0;KIDS ASSEMBLER;;Dec 22, 2026
 ; D EN^ZZKJSON                        asks for everything
 ; S X=$$BUILD^ZZKJSON(NAME,DIR)       a build defined on this system
 ; S X=$$FILE^ZZKJSON(PATH,FILE,DIR)   a KIDS host file, not installed; a build name
 ;                                     as 4th parameter takes just that build
 ; S X=$$TG^ZZKJSON(ROOT,DIR)          a transport global, such as
 ;                                     $NA(^XTMP("XPDI",XPDA)) once loaded
 ; Each returns the number of files written, or -1^reason.
 ; DIR must exist. Routines are written as .m, everything else as .json.
 ; Nothing is installed and no VistA file is changed. The pre-transportation routine
 ; of a build is not run; if yours matters, make the transport global with KIDS and use $$TG.
 Q
 ;
EN ;interactive
 N DIC,DIR,DIRUT,DTOUT,DUOUT,DIROUT,X,Y,ZZD,ZZF,ZZN,ZZP,ZZS
 S DIR(0)="S^B:Build on this system;H:KIDS host file",DIR("A")="Extract from",DIR("B")="B"
 D ^DIR Q:$D(DIRUT)  S ZZS=Y K DIR
 I ZZS="B" S DIC=9.6,DIC(0)="AEMQ" D ^DIC Q:Y<1  S ZZN=$P(Y,U,2)
 I ZZS="H" D  Q:$D(DIRUT)
 . S DIR(0)="F^1:200",DIR("A")="Directory of the KIDS file" D ^DIR Q:$D(DIRUT)  S ZZP=Y
 . S DIR("A")="File name" D ^DIR Q:$D(DIRUT)  S ZZF=Y
 K DIR S DIR(0)="F^1:200",DIR("A")="Write the JSON files to directory" D ^DIR Q:$D(DIRUT)  S ZZD=Y
 I ZZS="B" S X=$$BUILD(ZZN,ZZD)
 E  S X=$$FILE(ZZP,ZZF,ZZD)
 W !!,$S(X<0:"Stopped: "_$P(X,U,2,9),1:X_" files written to "_ZZD)
 Q
 ;
BUILD(NAME,DIR) ;export a build from file 9.6, using Kernel's own transport code
 N X
 K ^TMP("ZZKJ",$J) S X=$$BLD(NAME,DIR) K ^TMP("ZZKJ",$J)
 Q X
 ;
BLD(NAME,DIR) ;one build, or each build of a multi-package
 N CNT,DA,I,X,Z
 S DA=+$O(^XPD(9.6,"B",$E(NAME,1,50),0)),Z=$G(^XPD(9.6,DA,0))
 I $P(Z,U)'=NAME Q "-1^No build named "_NAME
 I $P(Z,U,3)=2 Q "-1^A global package has no components"
 S CNT=$$ONE(DA,NAME,DIR) Q:CNT<0 CNT
 I $P(Z,U,3)=1 S I=0 F  S I=$O(^XPD(9.6,DA,10,I)) Q:'I  D  Q:CNT<0
 . S X=$P($G(^XPD(9.6,DA,10,I,0)),U) Q:X=""  S X=$$BLD(X,DIR),CNT=$S(X<0:X,1:CNT+X)
 Q CNT
 ;
ONE(XPDA,XPDNM,DIR) ;transport global for one build, exported and then removed
 N DIERR,I,J,NEW,P,RES,T,V,X,XPD,XPDERR,XPDFMSG,XPDGREF,XPDSEQ,XPDSIZ,XPDSIZA,XPDT,XPDVER,Y,Y0,Z
 L +^XPD(9.6,XPDA):5 E  Q "-1^Someone is editing "_XPDNM
 S T=$NA(^TMP("ZZKJ",$J,"SAVE")) K @T
 ; keep anything already there: a transport global, and the checksums Kernel notes in the build
 M @T@("X")=^XTMP("XPDT",XPDA) K ^XTMP("XPDT",XPDA)
 S I=0 F  S I=$O(^XPD(9.6,XPDA,"KRN",I)) Q:'I  S J=0 F  S J=$O(^XPD(9.6,XPDA,"KRN",I,"NM",J)) Q:'J  S:$D(^(J,0))#2 @T@("N",I,J)=^(0)
 ; a build that was never transported has no build number, and Kernel's loader needs one
 S NEW='$D(^XPD(9.6,XPDA,6.3)) S:NEW ^XPD(9.6,XPDA,6.3)=1
 S XPDT=1,XPDT(1)=XPDA_U_XPDNM,XPDT("DA",XPDA)=1,XPDGREF="^XTMP(""XPDT"","_XPDA_",""TEMP"")"
 S P=$P(^XPD(9.6,XPDA,0),U,2),XPDVER=$S(P:$$VER^XPDUTL(XPDNM)_U_$$PKG^XPDUTL(XPDNM),1:"")
 S RES="-1^Kernel could not collect "_XPDNM D COLLECT
 S I=0 F  S I=$O(@T@("N",I)) Q:'I  S J=0 F  S J=$O(@T@("N",I,J)) Q:'J  S ^XPD(9.6,XPDA,"KRN",I,"NM",J,0)=@T@("N",I,J)
 K:NEW ^XPD(9.6,XPDA,6.3)
 K ^XTMP("XPDT",XPDA) M ^XTMP("XPDT",XPDA)=@T@("X") K @T
 L -^XPD(9.6,XPDA)
 Q RES
 ;
COLLECT ;runs under an error trap, so that ONE always puts back what it set aside
 N $ESTACK,$ETRAP
 S $ETRAP="S RES=""-1^""_XPDNM_"": ""_$$EC^%ZOSV Q:$ESTACK&$QUIT 0 Q:$ESTACK  S $ECODE="""" Q"
 F X="DD^XPDTC","KRN^XPDTC","QUES^XPDTC","INT^XPDTC" D @X Q:$D(XPDERR)
 Q:$D(XPDERR)
 D HEAD S RES=$$OUT($NA(^XTMP("XPDT",XPDA)),DIR)
 Q
 ;
HEAD ;build and package sections. BLD^XPDTC would also update the Package file, so it is not called
 N G,I,N,V
 S G=$NA(^XTMP("XPDT",XPDA))
 M @G@("BLD",XPDA)=^XPD(9.6,XPDA)
 S @G@("VER")=$$VERSION^XPDUTL("XU")_U_$$VERSION^XPDUTL("VA FILEMAN"),@G@("MBREQ")=0
 I 'P S $P(@G@("BLD",XPDA,0),U,2)="" Q
 S $P(@G@("BLD",XPDA,0),U,2)=$P($G(^DIC(9.4,P,0)),U) Q:'$D(^DIC(9.4,P,0))
 S @G@("PKG",P,-1)="1^1",V=^DIC(9.4,P,0) S:$P(V,U,4) $P(V,U,4)=$P($G(^DIC(9.2,+$P(V,U,4),0)),U) S @G@("PKG",P,0)=V
 S @G@("PKG",P,22,0)="^"_$P($G(^DD(9.4,22,0)),U,2)_"^1^1"
 S V=$$VER^XPDUTL(XPDNM),I=+$O(^DIC(9.4,P,22,"B",V,0)) S:'I I=+$O(^DIC(9.4,P,22,"B",+V,0))
 I XPDNM'["*" D  Q
 . F N=1,5,7,"DEV","VERSION" M @G@("PKG",P,N)=^DIC(9.4,P,N)
 . I I M @G@("PKG",P,22,1)=^DIC(9.4,P,22,I) Q
 . S @G@("PKG",P,22,1,0)=V_U_$P(^XPD(9.6,XPDA,0),U,4)
 S @G@("PKG",P,22,1,0)=$G(^DIC(9.4,P,22,I,0),V)
 S @G@("PKG",P,22,1,"PAH",1,0)=$P(XPDNM,"*",3)_U_$P(^XPD(9.6,XPDA,0),U,4)
 S N=$O(^XPD(9.6,XPDA,1,0)) M:N @G@("PKG",P,22,1,"PAH",1,1)=^XPD(9.6,XPDA,1)
 Q
 ;
FILE(PATH,FNAME,DIR,ONLY) ;read a KIDS host file the way XPDIL does, then export every build in it
 N BLD,CNT,END,ERR,I,NAME,POP,ROOT,T,X,Y
 K ^TMP("ZZKJ",$J) S T=$NA(^TMP("ZZKJ",$J,"READ")),ONLY=$G(ONLY)
 D OPEN^%ZISH("ZZKJR",PATH,FNAME,"R") I $G(POP) Q "-1^Cannot open "_PATH_FNAME
 S (BLD,END,I)=0,ERR="" U IO
 F I=1:1 D RD(.X) Q:END!($E(X,1,8)="**KIDS**")
 I END S ERR="Not a KIDS file"
 I ERR="",$E(X,1,15)="**KIDS**GLOBALS" S ERR="A global distribution has no components"
 I ERR="" F  D RD(.X) Q:END!(X="**INSTALL NAME**")
 I ERR="" F  Q:END!(X'="**INSTALL NAME**")  D
 . D RD(.NAME) S BLD=BLD+1,@T@(BLD)=NAME,ROOT=$E($NA(@T@(BLD)),1,$L($NA(@T@(BLD)))-1)_","
 . F  D RD(.X) Q:END!(X="**INSTALL NAME**")!(X="**END**")  D RD(.Y) Q:END  S:'$$LIT(X) ERR="Not a KIDS subscript: "_X,END=2 Q:END  S @(ROOT_X)=Y
 D CLOSE^%ZISH("ZZKJR")
 ; nothing in the file is ever run
 I ERR="",END S ERR="The file ends too early"
 I ERR="",'BLD S ERR="No builds in the file"
 S CNT=0 I ERR="" F I=1:1:BLD I ONLY=""!(ONLY=@T@(I)) S X=$$OUT($NA(@T@(I)),DIR) S:X<0 ERR=$P(X,U,2,9) Q:X<0  S CNT=CNT+X
 I ERR="",'CNT S ERR="No build named "_ONLY_" in the file"
 K ^TMP("ZZKJ",$J)
 Q $S(ERR]"":"-1^"_ERR,1:CNT)
 ;
LIT(X) ;1 if X is only literal subscripts and the closing parenthesis, so that it is safe to use
 N I,R S R=""
 F I=1:2:$L(X,"""") S R=R_$P(X,"""",I)
 Q $L(X,"""")#2&($E(X,$L(X))=")")&($L(R,")")=2)&($TR(R,"0123456789.,-)")="")
 ;
RD(X) ;one line from the open file; END=1 when there are no more
 R X:10 I '$T S END=1
 I $$STATUS^%ZISH S END=1
 I $E(X,$L(X))=$C(13) S X=$E(X,1,$L(X)-1)
 Q
 ;
TG(GR,DIR) ;export the transport global at closed root GR
 N X
 K ^TMP("ZZKJ",$J) S X=$$OUT(GR,DIR) K ^TMP("ZZKJ",$J)
 Q X
 ;
OUT(GR,DIR) ;write the files of one transport global
 N BN,BNUM,CNT,ERR,I,TMP,Z
 S TMP=$NA(^TMP("ZZKJ",$J,"OUT")) K @TMP
 I '$$ISDIR(DIR) Q "-1^No such directory: "_DIR
 S BN=$O(@GR@("BLD",0)) I 'BN Q "-1^No build in the transport global"
 S (CNT,ERR)=0,BNUM="Build "_+$G(@GR@("BLD",BN,6.3))
 D RTN^ZZKJSON3,KRN^ZZKJSON3 D:'ERR FILES^ZZKJSON2 D:'ERR LIST^ZZKJSON3
 K @TMP
 Q $S(ERR:"-1^"_$P(ERR,U,2),1:CNT)
 ;
ISDIR(D) ;0 if %ZISH rejects the directory. Its own OPEN can miss that on GT.M and write elsewhere
 N $ESTACK,$ETRAP,X
 S $ETRAP="Q:$ESTACK&$QUIT 0 Q:$ESTACK  S $ECODE="""" Q 0"
 S X=$$DEFDIR^%ZISH(D)
 Q X]""
